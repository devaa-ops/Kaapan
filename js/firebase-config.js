// ========== KAAPAN Firebase Configuration ==========

// Main Kaapan Database (Users, Routines, Medical History)
const KAAPAN_DB = {
  url: 'https://kaapan-78013-default-rtdb.firebaseio.com',
  apiKey: 'JiYgD38olIayZSHlmaE2iuQF3anQjMXftG2Uj4cE'
};

// ESP32 Health Sensor Database (Vitals, Location)
const ESP32_DB = {
  url: 'https://esp32-health-258a1-default-rtdb.firebaseio.com',
  apiKey: 'w2oc0kuuRCQbWLRyypFxFx8CaGsLfN3TQ1G1sPT0'
};

// Google Maps API Key
const MAPS_API_KEY = 'AIzaSyDR3tbyTqI54W5EfwBzONJNU1Xb6Rr1k4Q';

// Twilio Config (for server-side use)
const TWILIO_CONFIG = {
  apiKeySid: 'SKbf7ecf8598a93342503eff24ed70ad1d'
};

// ========== Firebase REST API Helpers ==========

async function firebaseGet(db, path) {
  try {
    const res = await fetch(`${db.url}/${path}.json?auth=${db.apiKey}`);
    if (!res.ok) throw new Error(`Firebase GET failed: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error('Firebase GET Error:', err);
    throw err;
  }
}

async function firebasePut(db, path, data) {
  try {
    const jsonBody = JSON.stringify(data);
    console.log(`Firebase PUT to ${path} (${jsonBody.length} bytes)`);
    const res = await fetch(`${db.url}/${path}.json?auth=${db.apiKey}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: jsonBody
    });
    const responseText = await res.text();
    if (!res.ok) {
      console.error('Firebase PUT response:', responseText);
      throw new Error(`Firebase PUT failed: ${res.status} - ${responseText}`);
    }
    try {
      return JSON.parse(responseText);
    } catch (e) {
      return responseText;
    }
  } catch (err) {
    console.error('Firebase PUT Error:', err);
    throw err;
  }
}

async function firebasePost(db, path, data) {
  try {
    const res = await fetch(`${db.url}/${path}.json?auth=${db.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(`Firebase POST failed: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error('Firebase POST Error:', err);
    throw err;
  }
}

async function firebasePatch(db, path, data) {
  try {
    const res = await fetch(`${db.url}/${path}.json?auth=${db.apiKey}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(`Firebase PATCH failed: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error('Firebase PATCH Error:', err);
    throw err;
  }
}

async function firebaseDelete(db, path) {
  try {
    const res = await fetch(`${db.url}/${path}.json?auth=${db.apiKey}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error(`Firebase DELETE failed: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error('Firebase DELETE Error:', err);
    throw err;
  }
}

// ========== Utility Functions ==========

function generateUniqueId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let id = 'KP';
  for (let i = 0; i < 6; i++) {
    id += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return id;
}

function hashPassword(password) {
  // Simple hash for demo - in production use bcrypt on server
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return 'h' + Math.abs(hash).toString(36);
}

function showToast(message, type = 'info') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type]}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'slideIn 0.3s ease-out reverse';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

function showLoading(message = 'Loading...') {
  const overlay = document.createElement('div');
  overlay.className = 'loading-overlay';
  overlay.id = 'loading-overlay';
  overlay.innerHTML = `<div class="spinner"></div><p>${message}</p>`;
  document.body.appendChild(overlay);
}

function hideLoading() {
  const overlay = document.getElementById('loading-overlay');
  if (overlay) overlay.remove();
}

function getCurrentUser() {
  const user = localStorage.getItem('kaapan_user');
  return user ? JSON.parse(user) : null;
}

function setCurrentUser(user) {
  localStorage.setItem('kaapan_user', JSON.stringify(user));
}

function logout() {
  localStorage.removeItem('kaapan_user');
  window.location.href = 'index.html';
}

function formatTime(date) {
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}

function formatDate(date) {
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

function getTimeUntilReset() {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  const diff = tomorrow - now;
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${minutes}m`;
}
