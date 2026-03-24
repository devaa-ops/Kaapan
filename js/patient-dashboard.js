// ========== KAAPAN Patient Dashboard Logic ==========

let patientData = null;
let patientLocation = null;
let vitalsInterval = null;
let timerInterval = null;
let ecgPoints = [];
let ecgPointsLarge = [];
let map = null;

// ========== INITIALIZATION ==========
document.addEventListener('DOMContentLoaded', async () => {
  const user = getCurrentUser();
  if (!user || user.type !== 'patient') {
    window.location.href = 'index.html';
    return;
  }
  
  document.getElementById('welcomeText').textContent = `Welcome, ${user.name || 'Patient'}!`;
  document.getElementById('uniqueIdBadge').textContent = `ID: ${user.uniqueId}`;
  
  updateDateTime();
  setInterval(updateDateTime, 60000);
  
  // Load patient data
  await loadPatientData(user.uniqueId);
  
  // Start real-time vitals polling
  startVitalsPolling();
  
  // Start routine reset timer
  startResetTimer();
  
  // Check for routine reset
  checkRoutineReset();
  
  // Start emergency monitoring
  startEmergencyMonitoring();
});

function updateDateTime() {
  const now = new Date();
  const el = document.getElementById('currentDateTime');
  if (el) el.textContent = formatDate(now) + ' | ' + formatTime(now);
}

// ========== LOAD PATIENT DATA ==========
async function loadPatientData(uniqueId) {
  try {
    patientData = await firebaseGet(KAAPAN_DB, `patients/${uniqueId}`);
    if (!patientData) {
      showToast('Patient data not found', 'error');
      return;
    }
    
    // Load settings
    if (patientData.profile) {
      document.getElementById('settingsName').value = patientData.profile.name || '';
      document.getElementById('settingsEmail').value = patientData.profile.email || '';
      document.getElementById('settingsPhone').value = patientData.profile.phone || '';
      document.getElementById('settingsLanguage').value = patientData.profile.language || 'english';
      document.getElementById('settingsUniqueId').textContent = patientData.profile.uniqueId || '';
    }
    
    // Load medical conditions
    loadMedicalConditions();
    
    // Load medicines
    loadMedicines();
    
    // Load routine
    loadRoutine();
    
    // Load medical history PDF
    loadMedicalHistory();
    
    // Load emergencies
    loadEmergencies();
    
    // Load emergency contacts
    loadEmergencyContacts();
    
  } catch (err) {
    console.error('Error loading patient data:', err);
    showToast('Failed to load patient data', 'error');
  }
}

function loadMedicalConditions() {
  const container = document.getElementById('patientConditions');
  if (!container || !patientData.medicalConditions) return;
  
  const conditionLabels = {
    diabetes: '🩸 Diabetes',
    thyroid: '🦋 Thyroid',
    pregnancy: '🤰 Pregnancy',
    heart_issues: '❤️ Heart Issues'
  };
  
  container.innerHTML = '';
  const conditions = Array.isArray(patientData.medicalConditions) 
    ? patientData.medicalConditions 
    : Object.values(patientData.medicalConditions);
    
  conditions.forEach(cond => {
    const badge = document.createElement('span');
    badge.className = 'condition-badge';
    badge.textContent = conditionLabels[cond] || cond;
    container.appendChild(badge);
  });
}

function loadMedicines() {
  const container = document.getElementById('patientMedicines');
  if (!container || !patientData.medicines) return;
  
  const medicines = Array.isArray(patientData.medicines) 
    ? patientData.medicines 
    : Object.values(patientData.medicines);
  
  container.innerHTML = '';
  medicines.forEach(med => {
    const div = document.createElement('div');
    div.style.cssText = 'padding:10px 14px; background:var(--light-gray); border-radius:8px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;';
    div.innerHTML = `
      <div>
        <strong>💊 ${med.name}</strong> ${med.dosage ? `(${med.dosage})` : ''}
      </div>
      <span style="font-size:0.8rem; padding:4px 10px; border-radius:20px; 
        background:${med.timing === 'before_food' ? '#FEF3C7' : '#D1FAE5'}; 
        color:${med.timing === 'before_food' ? '#92400E' : '#065F46'};">
        ${med.timing === 'before_food' ? '🍽️ Before Food' : '🍽️ After Food'}
      </span>
    `;
    container.appendChild(div);
  });
}

// ========== ROUTINE MANAGEMENT ==========
function loadRoutine() {
  if (!patientData.routine || !patientData.routine.items) return;
  
  const items = Array.isArray(patientData.routine.items) 
    ? patientData.routine.items 
    : Object.values(patientData.routine.items);
  
  // Load progress from Firebase
  const progress = patientData.routineProgress || {};
  
  renderRoutineWithCheckboxes(items, progress, 'overviewRoutineList');
  renderRoutineWithCheckboxes(items, progress, 'fullRoutineList');
  updateRoutineProgress(items, progress);
}

function renderRoutineWithCheckboxes(items, progress, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  
  container.innerHTML = '';
  
  items.forEach((item, index) => {
    const isCompleted = progress[`task_${index}`] === true;
    const icon = CATEGORY_ICONS[item.category] || '📌';
    
    const li = document.createElement('li');
    li.className = 'routine-item';
    li.innerHTML = `
      <input type="checkbox" ${isCompleted ? 'checked' : ''} 
        onchange="toggleRoutineTask(${index}, this.checked)">
      <span class="time">${formatTime12h(item.time)}</span>
      <span>${icon}</span>
      <span class="task ${isCompleted ? 'completed' : ''}">${item.task}</span>
    `;
    container.appendChild(li);
  });
}

async function toggleRoutineTask(index, completed) {
  const user = getCurrentUser();
  if (!user) return;
  
  try {
    await firebasePatch(KAAPAN_DB, `patients/${user.uniqueId}/routineProgress`, {
      [`task_${index}`]: completed
    });
    
    // Update local data
    if (!patientData.routineProgress) patientData.routineProgress = {};
    patientData.routineProgress[`task_${index}`] = completed;
    
    const items = Array.isArray(patientData.routine.items) 
      ? patientData.routine.items 
      : Object.values(patientData.routine.items);
    
    updateRoutineProgress(items, patientData.routineProgress);
    
    // Sync both lists
    renderRoutineWithCheckboxes(items, patientData.routineProgress, 'overviewRoutineList');
    renderRoutineWithCheckboxes(items, patientData.routineProgress, 'fullRoutineList');
    
  } catch (err) {
    console.error('Error updating routine:', err);
    showToast('Failed to update task', 'error');
  }
}

function updateRoutineProgress(items, progress) {
  const total = items.length;
  let completed = 0;
  for (const key in progress) {
    if (progress[key] === true) completed++;
  }
  
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  
  ['routineProgress', 'routineProgress2'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.width = `${pct}%`;
  });
  
  const compEl = document.getElementById('completedTasks');
  const totalEl = document.getElementById('totalTasks');
  if (compEl) compEl.textContent = completed;
  if (totalEl) totalEl.textContent = total;
}

async function checkRoutineReset() {
  const user = getCurrentUser();
  if (!user || !patientData || !patientData.routine) return;
  
  const lastReset = new Date(patientData.routine.lastReset || 0);
  const now = new Date();
  
  // Reset if it's a new day
  if (lastReset.toDateString() !== now.toDateString()) {
    try {
      await firebasePatch(KAAPAN_DB, `patients/${user.uniqueId}/routine`, {
        lastReset: now.toISOString()
      });
      await firebasePut(KAAPAN_DB, `patients/${user.uniqueId}/routineProgress`, {});
      patientData.routineProgress = {};
      loadRoutine();
      showToast('Daily routine has been reset!', 'info');
    } catch (err) {
      console.error('Error resetting routine:', err);
    }
  }
}

function startResetTimer() {
  function update() {
    const timeStr = getTimeUntilReset();
    ['resetTimer', 'resetTimer2'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = timeStr;
    });
  }
  update();
  timerInterval = setInterval(update, 60000);
}

// Routine tab switching
function showRoutineType(type) {
  document.querySelectorAll('#section-routine .tab').forEach(t => t.classList.remove('active'));
  const tabs = document.querySelectorAll('#section-routine .tab');
  
  if (type === 'daily') {
    tabs[0].classList.add('active');
    document.getElementById('fullRoutineList').classList.remove('hidden');
    document.getElementById('customRoutineEditor').classList.add('hidden');
  } else {
    tabs[1].classList.add('active');
    document.getElementById('fullRoutineList').classList.add('hidden');
    document.getElementById('customRoutineEditor').classList.remove('hidden');
    loadCustomRoutineEditor();
  }
}

function loadCustomRoutineEditor() {
  const container = document.getElementById('editCustomItems');
  container.innerHTML = '';
  
  if (patientData && patientData.routine && patientData.routine.items) {
    const items = Array.isArray(patientData.routine.items) 
      ? patientData.routine.items 
      : Object.values(patientData.routine.items);
    
    items.forEach(item => {
      addEditCustomItemWith(item.time, item.task);
    });
  } else {
    addEditCustomItem();
  }
}

function addEditCustomItem() {
  addEditCustomItemWith('08:00', '');
}

function addEditCustomItemWith(time, task) {
  const container = document.getElementById('editCustomItems');
  const div = document.createElement('div');
  div.className = 'medicine-entry';
  div.style.gridTemplateColumns = '120px 1fr auto';
  div.innerHTML = `
    <div class="form-group" style="margin:0">
      <label>Time</label>
      <input type="time" class="form-control edit-time" value="${time}">
    </div>
    <div class="form-group" style="margin:0">
      <label>Activity</label>
      <input type="text" class="form-control edit-task" value="${task}" placeholder="Enter activity...">
    </div>
    <button type="button" class="btn-remove" onclick="this.closest('.medicine-entry').remove()">✕</button>
  `;
  container.appendChild(div);
}

async function saveCustomRoutine() {
  const user = getCurrentUser();
  if (!user) return;
  
  const items = [];
  document.querySelectorAll('#editCustomItems .medicine-entry').forEach(entry => {
    const time = entry.querySelector('.edit-time').value;
    const task = entry.querySelector('.edit-task').value.trim();
    if (task) items.push({ time, task, category: 'custom' });
  });
  
  items.sort((a, b) => a.time.localeCompare(b.time));
  
  showLoading('Saving routine...');
  try {
    await firebasePatch(KAAPAN_DB, `patients/${user.uniqueId}/routine`, {
      type: 'custom',
      items: items,
      lastReset: new Date().toISOString()
    });
    await firebasePut(KAAPAN_DB, `patients/${user.uniqueId}/routineProgress`, {});
    
    patientData.routine.items = items;
    patientData.routineProgress = {};
    loadRoutine();
    showToast('Custom routine saved!', 'success');
  } catch (err) {
    showToast('Failed to save routine', 'error');
  }
  hideLoading();
}

// ========== VITALS FROM ESP32 ==========
function startVitalsPolling() {
  fetchVitals();
  vitalsInterval = setInterval(fetchVitals, 3000); // Poll every 3 seconds
}

async function fetchVitals() {
  try {
    const data = await firebaseGet(ESP32_DB, '/');
    if (!data) return;
    
    // Update temperature
    const temp = data.temperature || data.temp || data.Temperature || '--';
    updateVitalDisplay('temp', temp, '°C', getTemperatureStatus(temp));
    
    // Update heart rate
    const hr = data.heartRate || data.heart_rate || data.HeartRate || data.bpm || '--';
    updateVitalDisplay('hr', hr, ' bpm', getHeartRateStatus(hr));
    
    // Update SpO2
    const spo2 = data.spo2 || data.SpO2 || data.oxygen || '--';
    updateVitalDisplay('spo2', spo2, '%', getSpO2Status(spo2));
    
    // Update ECG
    const ecg = data.ecg || data.ECG || data.ecgValue || null;
    if (ecg !== null) updateECG(ecg);
    
    // Check SOS
    const sos = data.sos || data.SOS || data.sosButton || false;
    updateSOS(sos);
    
    // Check location
    const lat = data.latitude || data.lat || (data.location && data.location.latitude) || (data.gps && data.gps.lat);
    const lng = data.longitude || data.lng || (data.location && data.location.longitude) || (data.gps && data.gps.lng);
    if (lat && lng) {
      patientLocation = { latitude: parseFloat(lat), longitude: parseFloat(lng) };
    }
    
    // Check thresholds for emergencies
    checkVitalThresholds(temp, hr, spo2);
    
  } catch (err) {
    console.error('Error fetching vitals:', err);
  }
}

function updateVitalDisplay(type, value, unit, status) {
  const mainIds = { temp: 'tempValue', hr: 'hrValue', spo2: 'spo2Value' };
  const statusIds = { temp: 'tempStatus', hr: 'hrStatus', spo2: 'spo2Status' };
  const vitalsIds = { temp: 'vitalsTemp', hr: 'vitalsHR', spo2: 'vitalsSpo2' };
  const vitalsStatusIds = { temp: 'vitalsTempStatus', hr: 'vitalsHRStatus', spo2: 'vitalsSpo2Status' };
  
  const displayValue = value !== '--' ? `${parseFloat(value).toFixed(1)}${unit}` : `--${unit}`;
  
  // Update overview cards
  const mainEl = document.getElementById(mainIds[type]);
  if (mainEl) mainEl.textContent = displayValue;
  
  const statusEl = document.getElementById(statusIds[type]);
  if (statusEl) {
    statusEl.textContent = status.text;
    statusEl.className = `stat-status ${status.class}`;
  }
  
  // Update vitals section
  const vitalsEl = document.getElementById(vitalsIds[type]);
  if (vitalsEl) vitalsEl.textContent = displayValue;
  
  const vitalsStatusEl = document.getElementById(vitalsStatusIds[type]);
  if (vitalsStatusEl) {
    vitalsStatusEl.textContent = status.text;
    vitalsStatusEl.className = `stat-status ${status.class}`;
  }
}

function getTemperatureStatus(temp) {
  if (temp === '--') return { text: 'No data', class: 'warning' };
  const t = parseFloat(temp);
  if (t < 35) return { text: '⬇️ Low', class: 'danger' };
  if (t > 38) return { text: '⬆️ High', class: 'danger' };
  if (t >= 36.1 && t <= 37.2) return { text: 'Normal', class: 'normal' };
  return { text: 'Caution', class: 'warning' };
}

function getHeartRateStatus(hr) {
  if (hr === '--') return { text: 'No data', class: 'warning' };
  const h = parseFloat(hr);
  if (h < 50) return { text: '⬇️ Low', class: 'danger' };
  if (h > 120) return { text: '⬆️ High', class: 'danger' };
  if (h >= 60 && h <= 100) return { text: 'Normal', class: 'normal' };
  return { text: 'Caution', class: 'warning' };
}

function getSpO2Status(spo2) {
  if (spo2 === '--') return { text: 'No data', class: 'warning' };
  const s = parseFloat(spo2);
  if (s < 90) return { text: '⚠️ Critical', class: 'danger' };
  if (s < 95) return { text: 'Low', class: 'warning' };
  return { text: 'Normal', class: 'normal' };
}

// ECG Visualization
function updateECG(value) {
  updateECGLine(value, ecgPoints, 'ecgLine', 300, 80);
  updateECGLine(value, ecgPointsLarge, 'ecgLineLarge', 600, 120);
}

function updateECGLine(value, points, lineId, width, height) {
  const maxPoints = Math.floor(width / 3);
  points.push(parseFloat(value));
  if (points.length > maxPoints) points.shift();
  
  const line = document.getElementById(lineId);
  if (!line) return;
  
  // Normalize ECG values to SVG height
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  
  const pointStr = points.map((p, i) => {
    const x = (i / maxPoints) * width;
    const y = height - ((p - min) / range) * (height - 10) - 5;
    return `${x},${y}`;
  }).join(' ');
  
  line.setAttribute('points', pointStr);
}

// SOS
function updateSOS(active) {
  const card = document.getElementById('sosCard');
  const dot = document.getElementById('sosDot');
  const status = document.getElementById('sosStatus');
  const time = document.getElementById('sosTime');
  
  if (active) {
    card.classList.add('active');
    dot.classList.add('active');
    status.textContent = '🆘 SOS ACTIVE - EMERGENCY';
    status.style.color = 'var(--danger)';
    time.textContent = formatTime(new Date());
    
    // Trigger emergency
    addEmergency('SOS Button Activated', 'Patient pressed the SOS emergency button');
  } else {
    card.classList.remove('active');
    dot.classList.remove('active');
    status.textContent = 'SOS: Inactive';
    status.style.color = '';
    time.textContent = '';
  }
}

// Vital Thresholds Check
async function checkVitalThresholds(temp, hr, spo2) {
  const emergencies = [];
  
  if (temp !== '--') {
    const t = parseFloat(temp);
    if (t < 35) emergencies.push({ title: 'Low Temperature Alert', desc: `Temperature dropped to ${t}°C (Below 35°C threshold)` });
    if (t > 38) emergencies.push({ title: 'High Temperature Alert', desc: `Temperature rose to ${t}°C (Above 38°C threshold)` });
  }
  
  if (hr !== '--') {
    const h = parseFloat(hr);
    if (h < 50) emergencies.push({ title: 'Low Heart Rate Alert', desc: `Heart rate dropped to ${h} bpm (Below 50 bpm threshold)` });
    if (h > 120) emergencies.push({ title: 'High Heart Rate Alert', desc: `Heart rate rose to ${h} bpm (Above 120 bpm threshold)` });
  }
  
  if (spo2 !== '--') {
    const s = parseFloat(spo2);
    if (s < 90) emergencies.push({ title: 'Critical SpO2 Alert', desc: `Blood oxygen at ${s}% (Below 90% - Critical)` });
  }
  
  for (const e of emergencies) {
    addEmergency(e.title, e.desc);
  }
}

// ========== EMERGENCY MANAGEMENT ==========
let activeEmergencies = new Set();

async function addEmergency(title, description) {
  const key = title;
  if (activeEmergencies.has(key)) return; // Prevent duplicates within a session
  activeEmergencies.add(key);
  
  // Clear after 30 seconds to allow re-triggering
  setTimeout(() => activeEmergencies.delete(key), 30000);
  
  const user = getCurrentUser();
  if (!user) return;
  
  const emergency = {
    title,
    description,
    timestamp: new Date().toISOString(),
    acknowledged: false
  };
  
  try {
    await firebasePost(KAAPAN_DB, `patients/${user.uniqueId}/emergencies`, emergency);
    showEmergencyBanner(emergency);
    showToast(`🚨 EMERGENCY: ${title}`, 'error');
  } catch (err) {
    console.error('Error saving emergency:', err);
  }
}

function showEmergencyBanner(emergency) {
  const banner = document.getElementById('emergencyBanner');
  const list = document.getElementById('emergencyAlertsList');
  
  banner.classList.remove('hidden');
  
  const div = document.createElement('div');
  div.className = 'emergency-alert';
  div.innerHTML = `
    <span class="alert-icon">🚨</span>
    <div class="alert-content">
      <h4>${emergency.title}</h4>
      <p>${emergency.description}</p>
    </div>
    <span class="alert-time">${formatTime(new Date(emergency.timestamp))}</span>
  `;
  list.prepend(div);
}

async function loadEmergencies() {
  const user = getCurrentUser();
  if (!user || !patientData.emergencies) return;
  
  const emergencies = patientData.emergencies;
  const historyContainer = document.getElementById('emergencyHistory');
  const recentContainer = document.getElementById('recentAlerts');
  
  const emergencyList = Object.values(emergencies).sort((a, b) => 
    new Date(b.timestamp) - new Date(a.timestamp)
  );
  
  if (emergencyList.length === 0) return;
  
  // Show in emergency history section
  historyContainer.innerHTML = '';
  emergencyList.forEach(e => {
    const div = document.createElement('div');
    div.className = 'emergency-alert';
    div.innerHTML = `
      <span class="alert-icon">🚨</span>
      <div class="alert-content">
        <h4>${e.title}</h4>
        <p>${e.description}</p>
      </div>
      <span class="alert-time">${new Date(e.timestamp).toLocaleString()}</span>
    `;
    historyContainer.appendChild(div);
  });
  
  // Show recent in overview
  recentContainer.innerHTML = '';
  emergencyList.slice(0, 3).forEach(e => {
    const div = document.createElement('div');
    div.className = 'emergency-alert';
    div.innerHTML = `
      <span class="alert-icon">🚨</span>
      <div class="alert-content">
        <h4>${e.title}</h4>
        <p>${e.description}</p>
      </div>
      <span class="alert-time">${new Date(e.timestamp).toLocaleString()}</span>
    `;
    recentContainer.appendChild(div);
  });
}

function startEmergencyMonitoring() {
  // Check for new emergencies every 10 seconds
  setInterval(async () => {
    const user = getCurrentUser();
    if (!user) return;
    
    try {
      const emergencies = await firebaseGet(KAAPAN_DB, `patients/${user.uniqueId}/emergencies`);
      if (emergencies) {
        const newEmergencies = Object.values(emergencies).filter(e => !e.acknowledged);
        if (newEmergencies.length > 0) {
          document.getElementById('emergencyBanner').classList.remove('hidden');
        }
      }
    } catch (err) {}
  }, 10000);
}

// ========== MEDICAL HISTORY ==========
function loadMedicalHistory() {
  // Notes
  const notesEl = document.getElementById('medicalNotes');
  if (notesEl) {
    if (patientData.medicalHistory && patientData.medicalHistory.notes) {
      notesEl.textContent = patientData.medicalHistory.notes;
    } else {
      notesEl.textContent = 'No notes available';
    }
  }
  
  // PDF
  const pdfContainer = document.getElementById('pdfContainer');
  if (pdfContainer) {
    // Check multiple possible locations for PDF
    let pdfData = null;
    
    if (patientData.medicalHistory) {
      // Check if PDF is directly in medicalHistory.pdf
      if (patientData.medicalHistory.pdf) {
        pdfData = patientData.medicalHistory.pdf;
      }
      // Check if PDF is in medicalHistory.pdfFile
      else if (patientData.medicalHistory.pdfFile) {
        pdfData = patientData.medicalHistory.pdfFile;
      }
    }
    
    if (pdfData) {
      console.log('Loading PDF from medical history');
      pdfContainer.innerHTML = `
        <iframe src="${pdfData}" class="pdf-viewer" title="Medical History PDF"></iframe>
      `;
    } else {
      console.log('No PDF found in medical history');
      pdfContainer.innerHTML = `
        <div class="no-pdf">
          <span style="font-size:3rem;">📄</span>
          <p>No medical history uploaded yet</p>
        </div>
      `;
    }
  }
}

async function uploadNewPdf(input) {
  const file = input.files[0];
  if (!file || file.type !== 'application/pdf') {
    showToast('Please select a PDF file', 'error');
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    showToast('File must be less than 5MB', 'error');
    return;
  }
  
  showLoading('Uploading medical history...');
  const reader = new FileReader();
  reader.onload = async function(e) {
    const user = getCurrentUser();
    try {
      await firebasePatch(KAAPAN_DB, `patients/${user.uniqueId}/medicalHistory`, {
        pdf: e.target.result,
        uploadedAt: new Date().toISOString()
      });
      patientData.medicalHistory.pdf = e.target.result;
      loadMedicalHistory();
      showToast('Medical history updated!', 'success');
    } catch (err) {
      showToast('Upload failed', 'error');
    }
    hideLoading();
  };
  reader.readAsDataURL(file);
}

// ========== GOOGLE MAPS ==========
function loadMap(lat, lng) {
  const mapEl = document.getElementById('map');
  if (!mapEl || !window.google) return;
  
  map = new google.maps.Map(mapEl, {
    center: { lat, lng },
    zoom: 14,
    styles: [
      { featureType: 'poi.medical', stylers: [{ visibility: 'on' }] }
    ]
  });
  
  // Patient marker
  new google.maps.Marker({
    position: { lat, lng },
    map: map,
    title: 'Your Location',
    icon: {
      url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#0077B6" stroke="white" stroke-width="3"/><text x="20" y="25" text-anchor="middle" fill="white" font-size="16">👤</text></svg>'
      ),
      scaledSize: new google.maps.Size(40, 40)
    }
  });
  
  // Search nearby hospitals
  searchNearbyHospitals(lat, lng);
}

function searchNearbyHospitals(lat, lng) {
  if (!window.google || !map) return;
  
  const service = new google.maps.places.PlacesService(map);
  service.nearbySearch({
    location: { lat, lng },
    radius: 5000,
    type: 'hospital'
  }, (results, status) => {
    const container = document.getElementById('nearbyHospitals');
    if (!container) return;
    
    if (status === google.maps.places.PlacesServiceStatus.OK && results.length > 0) {
      container.innerHTML = '';
      results.slice(0, 8).forEach(place => {
        // Add marker
        new google.maps.Marker({
          position: place.geometry.location,
          map: map,
          title: place.name,
          icon: {
            url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(
              '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 30 30"><circle cx="15" cy="15" r="13" fill="#E63946" stroke="white" stroke-width="2"/><text x="15" y="20" text-anchor="middle" fill="white" font-size="12">🏥</text></svg>'
            ),
            scaledSize: new google.maps.Size(30, 30)
          }
        });
        
        // Add card
        const card = document.createElement('div');
        card.style.cssText = 'padding:14px; background:var(--light-gray); border-radius:10px;';
        card.innerHTML = `
          <strong style="font-size:0.9rem;">🏥 ${place.name}</strong>
          <p style="font-size:0.75rem; color:var(--gray); margin-top:4px;">${place.vicinity || ''}</p>
          ${place.rating ? `<p style="font-size:0.75rem; margin-top:4px;">⭐ ${place.rating}/5</p>` : ''}
          ${place.opening_hours ? `<p style="font-size:0.75rem; color:${place.opening_hours.open_now ? 'var(--success)' : 'var(--danger)'}; margin-top:2px;">
            ${place.opening_hours.open_now ? '🟢 Open Now' : '🔴 Closed'}</p>` : ''}
        `;
        container.appendChild(card);
      });
    } else {
      container.innerHTML = '<p style="color:var(--gray);">No hospitals found nearby</p>';
    }
  });
}

// ========== SETTINGS ==========
async function saveSettings() {
  const user = getCurrentUser();
  if (!user) return;
  
  showLoading('Saving settings...');
  try {
    await firebasePatch(KAAPAN_DB, `patients/${user.uniqueId}/profile`, {
      name: document.getElementById('settingsName').value.trim(),
      phone: document.getElementById('settingsPhone').value.trim(),
      language: document.getElementById('settingsLanguage').value
    });
    
    user.name = document.getElementById('settingsName').value.trim();
    setCurrentUser(user);
    document.getElementById('welcomeText').textContent = `Welcome, ${user.name}!`;
    
    showToast('Settings saved!', 'success');
  } catch (err) {
    showToast('Failed to save settings', 'error');
  }
  hideLoading();
}

// ========== EMERGENCY CONTACT MANAGEMENT ==========
function loadEmergencyContacts() {
  const container = document.getElementById('emergencyContacts');
  if (!container) return;
  
  const contacts = patientData?.emergencyContacts || [];
  
  if (contacts.length === 0) {
    container.innerHTML = '<p style="font-size:0.85rem; color:var(--text-secondary);">No emergency contacts added yet.</p>';
    return;
  }
  
  container.innerHTML = contacts.map((contact, index) => `
    <div style="display:flex; align-items:center; justify-content:space-between; padding:12px; background:var(--bg-secondary); border-radius:8px; margin-bottom:8px; border:1px solid var(--border-color);">
      <div>
        <div style="font-weight:600; color:var(--primary);">${contact.name}</div>
        <div style="font-size:0.85rem; color:var(--text-secondary);">${contact.phone}</div>
        ${contact.lastNotified ? `<div style="font-size:0.75rem; color:var(--text-secondary); margin-top:4px;">Last notified: ${new Date(contact.lastNotified).toLocaleString()}</div>` : ''}
      </div>
      <button class="btn btn-danger btn-sm" onclick="removeEmergencyContact(${index})">Remove</button>
    </div>
  `).join('');
}

async function addEmergencyContact() {
  const phoneInput = document.getElementById('newContactNumber');
  const nameInput = document.getElementById('newContactName');
  const phone = phoneInput.value.trim();
  const name = nameInput.value.trim();
  
  if (!phone || !name) {
    showToast('Please enter both phone number and name', 'error');
    return;
  }
  
  // Basic phone validation
  if (!/^\+?[\d\s\-\(\)]+$/.test(phone)) {
    showToast('Please enter a valid phone number', 'error');
    return;
  }
  
  const user = getCurrentUser();
  showLoading('Adding emergency contact...');
  
  try {
    // Get current contacts
    const contacts = patientData?.emergencyContacts || [];
    
    // Check if contact already exists
    if (contacts.some(c => c.phone === phone)) {
      showToast('This number is already added', 'warning');
      hideLoading();
      return;
    }
    
    // Add new contact
    const newContact = {
      name,
      phone,
      addedAt: new Date().toISOString()
    };
    
    contacts.push(newContact);
    
    // Save to Firebase
    await firebasePatch(KAAPAN_DB, `patients/${user.uniqueId}`, {
      emergencyContacts: contacts
    });
    
    // Update local data
    if (!patientData.emergencyContacts) {
      patientData.emergencyContacts = [];
    }
    patientData.emergencyContacts = contacts;
    
    // Send test SMS notification
    try {
      await sendTestSMS(phone, name, user.name || 'Patient');
      showToast(`Emergency contact added! Test SMS sent to ${name}`, 'success');
    } catch (smsErr) {
      console.error('SMS send failed:', smsErr);
      showToast(`Contact added, but test SMS failed. Please check server.`, 'warning');
    }
    
    // Clear inputs and reload list
    phoneInput.value = '';
    nameInput.value = '';
    loadEmergencyContacts();
    
  } catch (err) {
    console.error('Error adding emergency contact:', err);
    showToast('Failed to add emergency contact', 'error');
  }
  
  hideLoading();
}

async function removeEmergencyContact(index) {
  if (!confirm('Remove this emergency contact?')) return;
  
  const user = getCurrentUser();
  showLoading('Removing contact...');
  
  try {
    const contacts = patientData.emergencyContacts || [];
    contacts.splice(index, 1);
    
    await firebasePatch(KAAPAN_DB, `patients/${user.uniqueId}`, {
      emergencyContacts: contacts
    });
    
    patientData.emergencyContacts = contacts;
    loadEmergencyContacts();
    showToast('Emergency contact removed', 'success');
  } catch (err) {
    showToast('Failed to remove contact', 'error');
  }
  
  hideLoading();
}

async function sendTestSMS(phone, contactName, patientName) {
  // Call the Twilio SMS server to send test message
  const response = await fetch('http://localhost:3000/send-test-sms', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      to: phone,
      contactName,
      patientName
    })
  });
  
  if (!response.ok) {
    throw new Error('SMS server error');
  }
  
  return await response.json();
}

// ========== NAVIGATION ==========
function showSection(section) {
  // Hide all sections
  document.querySelectorAll('[id^="section-"]').forEach(el => el.classList.add('hidden'));
  
  // Show target section
  const target = document.getElementById(`section-${section}`);
  if (target) target.classList.remove('hidden');
  
  // Update nav
  document.querySelectorAll('.sidebar-nav a').forEach(a => a.classList.remove('active'));
  event.target.closest('a').classList.add('active');
  
  // Load map if location section
  if (section === 'location' && patientLocation) {
    setTimeout(() => loadMap(patientLocation.latitude, patientLocation.longitude), 100);
  }
  
  // Close mobile sidebar
  document.getElementById('sidebar').classList.remove('open');
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// Cleanup on page leave
window.addEventListener('beforeunload', () => {
  if (vitalsInterval) clearInterval(vitalsInterval);
  if (timerInterval) clearInterval(timerInterval);
});
