// ========== KAAPAN Patient Registration Logic ==========

let currentStep = 1;
let selectedConditions = [];
let pdfBase64 = null;
let generatedRoutine = [];
let routineType = 'generated'; // 'generated' or 'custom'

function toggleCheckbox(checkbox) {
  const item = checkbox.closest('.checkbox-item');
  item.classList.toggle('checked', checkbox.checked);
}

function goToStep(step) {
  // Validate current step before proceeding
  if (step > currentStep) {
    if (!validateStep(currentStep)) return;
  }
  
  // Hide all steps
  for (let i = 1; i <= 4; i++) {
    document.getElementById(`step${i}`).classList.add('hidden');
    document.getElementById(`step${i}Indicator`).classList.remove('active', 'completed');
  }
  
  // Show target step
  document.getElementById(`step${step}`).classList.remove('hidden');
  document.getElementById(`step${step}Indicator`).classList.add('active');
  
  // Mark completed steps
  for (let i = 1; i < step; i++) {
    document.getElementById(`step${i}Indicator`).classList.add('completed');
    if (document.getElementById(`line${i}`)) {
      document.getElementById(`line${i}`).classList.add('active');
    }
  }
  
  currentStep = step;
  
  // If going to step 4, generate routine
  if (step === 4) {
    generateAndDisplayRoutine();
  }
}

function validateStep(step) {
  if (step === 1) {
    const name = document.getElementById('fullName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    const age = document.getElementById('regAge').value;
    const gender = document.getElementById('regGender').value;
    const phone = document.getElementById('regPhone').value.trim();
    const language = document.getElementById('regLanguage').value;
    
    if (!name || !email || !password || !age || !gender || !phone || !language) {
      showToast('Please fill all required fields', 'error');
      return false;
    }
    if (password.length < 6) {
      showToast('Password must be at least 6 characters', 'error');
      return false;
    }
    return true;
  }
  
  if (step === 2) {
    // Get selected conditions
    selectedConditions = [];
    document.querySelectorAll('#conditionsGroup input[type="checkbox"]:checked').forEach(cb => {
      selectedConditions.push(cb.value);
    });
    if (selectedConditions.length === 0) {
      showToast('Please select at least one medical condition', 'error');
      return false;
    }
    return true;
  }
  
  if (step === 3) {
    return true; // PDF is optional
  }
  
  return true;
}

// Medicine management
function addMedicine() {
  const list = document.getElementById('medicinesList');
  const entry = document.createElement('div');
  entry.className = 'medicine-entry';
  entry.innerHTML = `
    <div class="form-group" style="margin:0">
      <label>Medicine Name</label>
      <input type="text" class="form-control med-name" placeholder="e.g., Metformin">
    </div>
    <div class="form-group" style="margin:0">
      <label>Dosage</label>
      <input type="text" class="form-control med-dosage" placeholder="e.g., 500mg">
    </div>
    <div class="form-group" style="margin:0">
      <label>When to take</label>
      <select class="form-control med-timing">
        <option value="before_food">Before Food</option>
        <option value="after_food">After Food</option>
      </select>
    </div>
    <button type="button" class="btn-remove" onclick="removeMedicine(this)" title="Remove">✕</button>
  `;
  list.appendChild(entry);
}

function removeMedicine(btn) {
  const entries = document.querySelectorAll('#medicinesList .medicine-entry');
  if (entries.length > 1) {
    btn.closest('.medicine-entry').remove();
  } else {
    showToast('At least one medicine entry is required', 'warning');
  }
}

function getMedicines() {
  const medicines = [];
  document.querySelectorAll('#medicinesList .medicine-entry').forEach(entry => {
    const nameEl = entry.querySelector('.med-name');
    const dosageEl = entry.querySelector('.med-dosage');
    const timingEl = entry.querySelector('.med-timing');
    if (nameEl && nameEl.value.trim()) {
      medicines.push({
        name: nameEl.value.trim(),
        dosage: dosageEl ? dosageEl.value.trim() : '',
        timing: timingEl ? timingEl.value : 'after_food'
      });
    }
  });
  return medicines;
}

// PDF upload
function handlePdfSelect(input) {
  const file = input.files[0];
  if (!file) return;
  
  if (file.type !== 'application/pdf') {
    showToast('Please select a PDF file', 'error');
    return;
  }
  
  if (file.size > 5 * 1024 * 1024) {
    showToast('File size must be less than 5MB', 'error');
    return;
  }
  
  document.getElementById('selectedFileName').textContent = `📄 ${file.name}`;
  
  const reader = new FileReader();
  reader.onload = function(e) {
    pdfBase64 = e.target.result;
  };
  reader.readAsDataURL(file);
}

// Routine tabs
function switchRoutineTab(type) {
  routineType = type;
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  
  if (type === 'generated') {
    document.getElementById('generatedRoutineTab').classList.remove('hidden');
    document.getElementById('customRoutineTab').classList.add('hidden');
    document.querySelectorAll('.tab')[0].classList.add('active');
  } else {
    document.getElementById('generatedRoutineTab').classList.add('hidden');
    document.getElementById('customRoutineTab').classList.remove('hidden');
    document.querySelectorAll('.tab')[1].classList.add('active');
  }
}

function generateAndDisplayRoutine() {
  const medicines = getMedicines();
  generatedRoutine = generateRoutine(selectedConditions, medicines);
  renderRoutineList(generatedRoutine, 'generatedRoutineList');
}

// Custom routine items
function addCustomRoutineItem() {
  const container = document.getElementById('customRoutineItems');
  const div = document.createElement('div');
  div.className = 'medicine-entry';
  div.style.gridTemplateColumns = '120px 1fr auto';
  div.innerHTML = `
    <div class="form-group" style="margin:0">
      <label>Time</label>
      <input type="time" class="form-control custom-time" value="08:00">
    </div>
    <div class="form-group" style="margin:0">
      <label>Activity / Medicine</label>
      <input type="text" class="form-control custom-task" placeholder="e.g., Take Metformin 500mg">
    </div>
    <button type="button" class="btn-remove" onclick="removeCustomItem(this)">✕</button>
  `;
  container.appendChild(div);
}

function removeCustomItem(btn) {
  const items = document.querySelectorAll('#customRoutineItems .medicine-entry');
  if (items.length > 1) {
    btn.closest('.medicine-entry').remove();
  }
}

function getCustomRoutine() {
  const items = [];
  document.querySelectorAll('#customRoutineItems .medicine-entry').forEach(entry => {
    const time = entry.querySelector('.custom-time').value;
    const task = entry.querySelector('.custom-task').value.trim();
    if (task) {
      items.push({ time, task, category: 'custom' });
    }
  });
  items.sort((a, b) => a.time.localeCompare(b.time));
  return items;
}

// Complete Registration
async function completeRegistration() {
  showLoading('Creating your personalized health plan...');
  
  try {
    const uniqueId = generateUniqueId();
    const medicines = getMedicines();
    const routine = routineType === 'custom' ? getCustomRoutine() : generatedRoutine;
    
    // Build patient data - store PDF separately to avoid payload too large
    const patientData = {
      profile: {
        name: document.getElementById('fullName').value.trim(),
        email: document.getElementById('regEmail').value.trim(),
        password: hashPassword(document.getElementById('regPassword').value),
        age: parseInt(document.getElementById('regAge').value),
        gender: document.getElementById('regGender').value,
        phone: document.getElementById('regPhone').value.trim(),
        language: document.getElementById('regLanguage').value,
        uniqueId: uniqueId,
        createdAt: new Date().toISOString()
      },
      medicalConditions: selectedConditions,
      medicines: medicines,
      medicalHistory: {
        pdf: null,
        hasPdf: pdfBase64 ? true : false,
        notes: document.getElementById('additionalNotes').value.trim(),
        uploadedAt: new Date().toISOString()
      },
      routine: {
        type: routineType,
        items: routine,
        lastReset: new Date().toISOString()
      },
      routineProgress: {},
      emergencies: {}
    };
    
    console.log('Saving patient data for ID:', uniqueId);
    console.log('Data size (approx):', JSON.stringify(patientData).length, 'bytes');
    
    // Save main patient data to Firebase (without PDF)
    await firebasePut(KAAPAN_DB, `patients/${uniqueId}`, patientData);
    console.log('Patient data saved successfully');
    
    // Save PDF separately if exists (can be large)
    if (pdfBase64) {
      try {
        await firebasePut(KAAPAN_DB, `patients/${uniqueId}/medicalHistory/pdf`, pdfBase64);
        console.log('PDF saved successfully');
      } catch (pdfErr) {
        console.warn('PDF upload failed (too large?), skipping:', pdfErr);
        showToast('Profile saved but PDF was too large. You can upload it later from the dashboard.', 'warning');
      }
    }
    
    // Set current user in localStorage
    setCurrentUser({
      type: 'patient',
      uniqueId: uniqueId,
      name: patientData.profile.name,
      email: patientData.profile.email
    });
    
    hideLoading();
    
    // Show unique ID modal
    document.getElementById('displayUniqueId').textContent = uniqueId;
    document.getElementById('uniqueIdModal').classList.remove('hidden');
    
    showToast('Registration successful!', 'success');
    
  } catch (err) {
    hideLoading();
    console.error('Registration error:', err);
    showToast('Registration failed: ' + (err.message || 'Unknown error. Check console.'), 'error');
  }
}
