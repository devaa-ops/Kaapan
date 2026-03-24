// ========== KAAPAN Hospital Dashboard Logic ==========

let currentPatientData = null;
let hospitalVitalsInterval = null;
let hospitalEcgPoints = [];

// ========== INITIALIZATION ==========
document.addEventListener('DOMContentLoaded', () => {
  const user = getCurrentUser();
  if (!user || user.type !== 'hospital') {
    window.location.href = 'index.html';
    return;
  }
  
  document.getElementById('hospitalName').textContent = user.name || 'Hospital';
  updateHospDateTime();
  setInterval(updateHospDateTime, 60000);
});

function updateHospDateTime() {
  const now = new Date();
  const el = document.getElementById('hospDateTime');
  if (el) el.textContent = formatDate(now) + ' | ' + formatTime(now);
}

// ========== PATIENT SEARCH ==========
async function searchPatient() {
  const patientId = document.getElementById('patientIdInput').value.trim().toUpperCase();
  const errorEl = document.getElementById('searchError');
  
  if (!patientId) {
    errorEl.textContent = 'Please enter a patient ID';
    errorEl.classList.remove('hidden');
    return;
  }
  
  errorEl.classList.add('hidden');
  showLoading('Searching patient records...');
  
  try {
    const data = await firebaseGet(KAAPAN_DB, `patients/${patientId}`);
    
    if (!data) {
      errorEl.textContent = `No patient found with ID: ${patientId}`;
      errorEl.classList.remove('hidden');
      hideLoading();
      return;
    }
    
    currentPatientData = data;
    showPatientView(patientId, data);
    hideLoading();
    showToast('Patient record loaded successfully', 'success');
    
  } catch (err) {
    hideLoading();
    errorEl.textContent = 'Error searching patient. Please try again.';
    errorEl.classList.remove('hidden');
    console.error('Search error:', err);
  }
}

// ========== DISPLAY PATIENT DATA ==========
function showPatientView(patientId, data) {
  // Switch sections
  document.getElementById('section-search').classList.add('hidden');
  document.getElementById('section-patientView').classList.remove('hidden');
  document.getElementById('navPatientView').style.display = '';
  
  // Update nav
  document.querySelectorAll('.sidebar-nav a').forEach(a => a.classList.remove('active'));
  document.getElementById('navPatientView').classList.add('active');
  
  const profile = data.profile || {};
  
  // Patient header
  document.getElementById('patientAvatar').textContent = (profile.name || '?').charAt(0).toUpperCase();
  document.getElementById('pvName').textContent = profile.name || 'Unknown';
  document.getElementById('pvInfo').textContent = `Age: ${profile.age || '--'} | Gender: ${(profile.gender || '--').charAt(0).toUpperCase() + (profile.gender || '').slice(1)}`;
  document.getElementById('pvContact').textContent = `📱 ${profile.phone || '--'} | 📧 ${profile.email || '--'} | 🌐 ${(profile.language || 'english').charAt(0).toUpperCase() + (profile.language || '').slice(1)}`;
  document.getElementById('pvUniqueId').textContent = patientId;
  
  // Conditions
  const condContainer = document.getElementById('pvConditions');
  condContainer.innerHTML = '';
  const conditionLabels = {
    diabetes: '🩸 Diabetes',
    thyroid: '🦋 Thyroid',
    pregnancy: '🤰 Pregnancy',
    heart_issues: '❤️ Heart Issues'
  };
  if (data.medicalConditions) {
    const conditions = Array.isArray(data.medicalConditions) ? data.medicalConditions : Object.values(data.medicalConditions);
    conditions.forEach(cond => {
      const badge = document.createElement('span');
      badge.className = 'condition-badge';
      badge.textContent = conditionLabels[cond] || cond;
      condContainer.appendChild(badge);
    });
  }
  
  // Medicines
  const medContainer = document.getElementById('pvMedicines');
  if (data.medicines) {
    const medicines = Array.isArray(data.medicines) ? data.medicines : Object.values(data.medicines);
    medContainer.innerHTML = '';
    medicines.forEach(med => {
      const div = document.createElement('div');
      div.style.cssText = 'padding:10px 14px; background:var(--light-gray); border-radius:8px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;';
      div.innerHTML = `
        <div><strong>💊 ${med.name}</strong> ${med.dosage ? `(${med.dosage})` : ''}</div>
        <span style="font-size:0.8rem; padding:4px 10px; border-radius:20px; 
          background:${med.timing === 'before_food' ? '#FEF3C7' : '#D1FAE5'}; 
          color:${med.timing === 'before_food' ? '#92400E' : '#065F46'};">
          ${med.timing === 'before_food' ? '🍽️ Before Food' : '🍽️ After Food'}
        </span>
      `;
      medContainer.appendChild(div);
    });
  }
  
  // Routine
  const routineContainer = document.getElementById('pvRoutineList');
  if (data.routine && data.routine.items) {
    const items = Array.isArray(data.routine.items) ? data.routine.items : Object.values(data.routine.items);
    const progress = data.routineProgress || {};
    
    routineContainer.innerHTML = '';
    items.forEach((item, index) => {
      const isCompleted = progress[`task_${index}`] === true;
      const icon = CATEGORY_ICONS[item.category] || '📌';
      const li = document.createElement('li');
      li.className = 'routine-item';
      li.innerHTML = `
        <span style="font-size:1.2rem;">${isCompleted ? '✅' : '⬜'}</span>
        <span class="time">${formatTime12h(item.time)}</span>
        <span>${icon}</span>
        <span class="task ${isCompleted ? 'completed' : ''}">${item.task}</span>
      `;
      routineContainer.appendChild(li);
    });
  }
  
  // Medical History PDF
  const pdfContainer = document.getElementById('pvPdfContainer');
  if (data.medicalHistory && data.medicalHistory.pdf) {
    pdfContainer.innerHTML = `
      <iframe src="${data.medicalHistory.pdf}" class="pdf-viewer" title="Patient Medical History"></iframe>
    `;
  }
  
  // Medical Notes
  const notesEl = document.getElementById('pvNotes');
  if (data.medicalHistory && data.medicalHistory.notes) {
    notesEl.textContent = data.medicalHistory.notes;
  }
  
  // Emergencies
  const emergContainer = document.getElementById('pvEmergencies');
  if (data.emergencies) {
    const emergencies = Object.values(data.emergencies).sort((a, b) => 
      new Date(b.timestamp) - new Date(a.timestamp)
    );
    
    if (emergencies.length > 0) {
      emergContainer.innerHTML = '';
      emergencies.forEach(e => {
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
        emergContainer.appendChild(div);
      });
    }
  }
  
  // Start vitals polling for this patient
  startHospitalVitalsPolling();
}

// ========== VITALS POLLING FOR HOSPITAL VIEW ==========
function startHospitalVitalsPolling() {
  if (hospitalVitalsInterval) clearInterval(hospitalVitalsInterval);
  
  fetchHospitalVitals();
  hospitalVitalsInterval = setInterval(fetchHospitalVitals, 3000);
}

async function fetchHospitalVitals() {
  try {
    const data = await firebaseGet(ESP32_DB, '/');
    if (!data) return;
    
    // Temperature
    const temp = data.temperature || data.temp || data.Temperature || '--';
    updateHospVital('pvTemp', 'pvTempStatus', temp, '°C', getHospTempStatus(temp));
    
    // Heart Rate
    const hr = data.heartRate || data.heart_rate || data.HeartRate || data.bpm || '--';
    updateHospVital('pvHR', 'pvHRStatus', hr, ' bpm', getHospHRStatus(hr));
    
    // SpO2
    const spo2 = data.spo2 || data.SpO2 || data.oxygen || '--';
    updateHospVital('pvSpo2', 'pvSpo2Status', spo2, '%', getHospSpo2Status(spo2));
    
    // ECG
    const ecg = data.ecg || data.ECG || data.ecgValue || null;
    if (ecg !== null) updateHospECG(ecg);
    
    // SOS
    const sos = data.sos || data.SOS || data.sosButton || false;
    updateHospSOS(sos);
    
    // Location - load map
    const lat = data.latitude || data.lat || (data.location && data.location.latitude) || (data.gps && data.gps.lat);
    const lng = data.longitude || data.lng || (data.location && data.location.longitude) || (data.gps && data.gps.lng);
    if (lat && lng) {
      loadHospitalPatientMap(parseFloat(lat), parseFloat(lng));
    }
    
  } catch (err) {
    console.error('Error fetching vitals:', err);
  }
}

function updateHospVital(valueId, statusId, value, unit, status) {
  const valEl = document.getElementById(valueId);
  const statEl = document.getElementById(statusId);
  
  if (valEl) valEl.textContent = value !== '--' ? `${parseFloat(value).toFixed(1)}${unit}` : `--${unit}`;
  if (statEl) {
    statEl.textContent = status.text;
    statEl.className = `stat-status ${status.class}`;
  }
}

function getHospTempStatus(t) {
  if (t === '--') return { text: 'No data', class: 'warning' };
  t = parseFloat(t);
  if (t < 35 || t > 38) return { text: '⚠️ Abnormal', class: 'danger' };
  if (t >= 36.1 && t <= 37.2) return { text: 'Normal', class: 'normal' };
  return { text: 'Caution', class: 'warning' };
}

function getHospHRStatus(h) {
  if (h === '--') return { text: 'No data', class: 'warning' };
  h = parseFloat(h);
  if (h < 50 || h > 120) return { text: '⚠️ Abnormal', class: 'danger' };
  if (h >= 60 && h <= 100) return { text: 'Normal', class: 'normal' };
  return { text: 'Caution', class: 'warning' };
}

function getHospSpo2Status(s) {
  if (s === '--') return { text: 'No data', class: 'warning' };
  s = parseFloat(s);
  if (s < 90) return { text: '⚠️ Critical', class: 'danger' };
  if (s < 95) return { text: 'Low', class: 'warning' };
  return { text: 'Normal', class: 'normal' };
}

function updateHospECG(value) {
  const maxPoints = 100;
  hospitalEcgPoints.push(parseFloat(value));
  if (hospitalEcgPoints.length > maxPoints) hospitalEcgPoints.shift();
  
  const line = document.getElementById('pvEcgLine');
  if (!line) return;
  
  const min = Math.min(...hospitalEcgPoints);
  const max = Math.max(...hospitalEcgPoints);
  const range = max - min || 1;
  
  const pointStr = hospitalEcgPoints.map((p, i) => {
    const x = (i / maxPoints) * 300;
    const y = 80 - ((p - min) / range) * 70 - 5;
    return `${x},${y}`;
  }).join(' ');
  
  line.setAttribute('points', pointStr);
}

function updateHospSOS(active) {
  const card = document.getElementById('pvSosCard');
  const dot = document.getElementById('pvSosDot');
  const status = document.getElementById('pvSosStatus');
  
  if (active) {
    card.classList.add('active');
    dot.classList.add('active');
    status.textContent = '🆘 SOS ACTIVE - EMERGENCY';
    status.style.color = 'var(--danger)';
  } else {
    card.classList.remove('active');
    dot.classList.remove('active');
    status.textContent = 'SOS: Inactive';
    status.style.color = '';
  }
}

// ========== HOSPITAL MAP ==========
let hospitalMap = null;
let hospitalMapLoaded = false;

function loadHospitalPatientMap(lat, lng) {
  if (hospitalMapLoaded || !window.google) return;
  hospitalMapLoaded = true;
  
  const mapEl = document.getElementById('hospitalMap');
  if (!mapEl) return;
  
  hospitalMap = new google.maps.Map(mapEl, {
    center: { lat, lng },
    zoom: 14
  });
  
  new google.maps.Marker({
    position: { lat, lng },
    map: hospitalMap,
    title: 'Patient Location',
    icon: {
      url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#E63946" stroke="white" stroke-width="3"/><text x="20" y="26" text-anchor="middle" fill="white" font-size="16">👤</text></svg>'
      ),
      scaledSize: new google.maps.Size(40, 40)
    }
  });
}

// ========== NAVIGATION ==========
function showHospSection(section) {
  document.getElementById('section-search').classList.add('hidden');
  document.getElementById('section-patientView').classList.add('hidden');
  
  const target = document.getElementById(`section-${section}`);
  if (target) target.classList.remove('hidden');
  
  document.querySelectorAll('.sidebar-nav a').forEach(a => a.classList.remove('active'));
  if (event && event.target) event.target.closest('a').classList.add('active');
}

function clearPatientView() {
  if (hospitalVitalsInterval) clearInterval(hospitalVitalsInterval);
  hospitalMapLoaded = false;
  hospitalEcgPoints = [];
  currentPatientData = null;
  
  document.getElementById('section-patientView').classList.add('hidden');
  document.getElementById('section-search').classList.remove('hidden');
  document.getElementById('navPatientView').style.display = 'none';
  
  document.querySelectorAll('.sidebar-nav a').forEach(a => a.classList.remove('active'));
  document.querySelector('.sidebar-nav a').classList.add('active');
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// Cleanup
window.addEventListener('beforeunload', () => {
  if (hospitalVitalsInterval) clearInterval(hospitalVitalsInterval);
});
