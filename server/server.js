// ========== KAAPAN Healthcare - Twilio SMS Backend Server ==========
const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');
const cron = require('node-cron');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ========== CONFIGURATION ==========
const PORT = process.env.PORT || 3000;

// Twilio Configuration
// NOTE: Replace these with your actual Twilio credentials
const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID || 'YOUR_ACCOUNT_SID'; // Starts with AC...
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN || 'YOUR_AUTH_TOKEN';
const TWILIO_API_KEY_SID = 'SKbf7ecf8598a93342503eff24ed70ad1d';
const TWILIO_PHONE_NUMBER = process.env.TWILIO_PHONE || '+1XXXXXXXXXX'; // Your Twilio phone number

// Firebase Configuration
const KAAPAN_DB_URL = 'https://kaapan-78013-default-rtdb.firebaseio.com';
const KAAPAN_DB_KEY = 'JiYgD38olIayZSHlmaE2iuQF3anQjMXftG2Uj4cE';
const ESP32_DB_URL = 'https://esp32-health-258a1-default-rtdb.firebaseio.com';
const ESP32_DB_KEY = 'w2oc0kuuRCQbWLRyypFxFx8CaGsLfN3TQ1G1sPT0';

// Initialize Twilio client
let twilioClient = null;
try {
  const twilio = require('twilio');
  twilioClient = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
  console.log('✅ Twilio client initialized');
} catch (err) {
  console.log('⚠️  Twilio not configured. SMS features disabled.');
  console.log('   Set TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN environment variables.');
}

// ========== FIREBASE HELPERS ==========
async function firebaseGet(url, key, path) {
  const res = await fetch(`${url}/${path}.json?auth=${key}`);
  return await res.json();
}

async function firebasePatch(url, key, path, data) {
  const res = await fetch(`${url}/${path}.json?auth=${key}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return await res.json();
}

async function firebasePost(url, key, path, data) {
  const res = await fetch(`${url}/${path}.json?auth=${key}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return await res.json();
}

// ========== SMS TEMPLATES ==========
const SMS_MESSAGES = {
  english: {
    medicine: (med, timing) => `KAAPAN Reminder: Time to take ${med} (${timing}). Reply OK to confirm.`,
    followup: (med) => `KAAPAN URGENT: You haven't confirmed taking ${med}. Reply to confirm or SOS for help.`,
    emergency: (name) => `KAAPAN EMERGENCY: Patient ${name} not responding to medication reminders!`,
    routine: (task, time) => `KAAPAN (${time}): ${task}`,
    sos: (name) => `KAAPAN SOS: Patient ${name} activated emergency SOS button!`
  },
  tamil: {
    medicine: (med, timing) => `KAAPAN: ${med} மருந்து எடுக்க நேரம் (${timing}). OK பதில் அனுப்புங்கள்.`,
    followup: (med) => `KAAPAN: ${med} எடுத்ததை உறுதிப்படுத்தவில்லை. உடனே பதில் அனுப்புங்கள்.`,
    emergency: (name) => `KAAPAN அவசரநிலை: ${name} மருந்து நினைவூட்டலுக்கு பதிலளிக்கவில்லை!`,
    routine: (task, time) => `KAAPAN (${time}): ${task}`,
    sos: (name) => `KAAPAN SOS: ${name} அவசர SOS பட்டன் அழுத்தினார்!`
  },
  hindi: {
    medicine: (med, timing) => `KAAPAN: ${med} दवा लेने का समय (${timing})। OK जवाब दें।`,
    followup: (med) => `KAAPAN: ${med} दवा की पुष्टि नहीं हुई। कृपया जवाब दें।`,
    emergency: (name) => `KAAPAN आपातकाल: ${name} ने दवा रिमाइंडर का जवाब नहीं दिया!`,
    routine: (task, time) => `KAAPAN (${time}): ${task}`,
    sos: (name) => `KAAPAN SOS: ${name} ने आपातकालीन SOS बटन दबाया!`
  }
};

// ========== TRACK PENDING ACKNOWLEDGMENTS ==========
const pendingAcks = new Map(); // messageId -> { patientId, medicine, sentAt, followupSent }

// ========== SEND SMS ==========
async function sendSMS(to, message) {
  if (!twilioClient) {
    console.log(`📱 [SMS MOCK] To: ${to} | Message: ${message}`);
    return { sid: 'mock_' + Date.now() };
  }
  
  try {
    const result = await twilioClient.messages.create({
      body: message,
      from: TWILIO_PHONE_NUMBER,
      to: to
    });
    console.log(`📱 SMS sent to ${to}: ${result.sid}`);
    return result;
  } catch (err) {
    console.error('SMS Error:', err.message);
    throw err;
  }
}

// ========== SEND MEDICINE REMINDER ==========
async function sendMedicineReminder(patientId, patient, medicine) {
  const lang = patient.profile.language || 'english';
  const phone = patient.profile.phone;
  if (!phone) return;
  
  const timing = medicine.timing === 'before_food' ? 'Before Food' : 'After Food';
  const medName = `${medicine.name} ${medicine.dosage || ''}`.trim();
  const message = SMS_MESSAGES[lang].medicine(medName, timing);
  
  try {
    const result = await sendSMS(phone, message);
    
    // Track for acknowledgment
    pendingAcks.set(result.sid, {
      patientId,
      patientName: patient.profile.name,
      phone,
      medicine: medName,
      language: lang,
      sentAt: Date.now(),
      followupSent: false
    });
    
    console.log(`⏰ Tracking ack for ${medName} - Patient ${patientId}`);
    
  } catch (err) {
    console.error(`Failed to send reminder to ${patientId}:`, err);
  }
}

// ========== CHECK FOR UNACKNOWLEDGED MESSAGES (every minute) ==========
async function checkPendingAcknowledgments() {
  const now = Date.now();
  
  for (const [messageId, data] of pendingAcks.entries()) {
    const elapsed = now - data.sentAt;
    
    // 5 minutes without acknowledgment - send follow-up
    if (elapsed > 5 * 60 * 1000 && !data.followupSent) {
      console.log(`⚠️  No ack for ${data.medicine} from ${data.patientId} after 5 min`);
      
      const message = SMS_MESSAGES[data.language].followup(data.medicine);
      await sendSMS(data.phone, message);
      data.followupSent = true;
      data.followupAt = now;
    }
    
    // 10 minutes without acknowledgment (5 min after follow-up) - EMERGENCY
    if (elapsed > 10 * 60 * 1000 && data.followupSent) {
      console.log(`🚨 EMERGENCY: No ack from ${data.patientId} after 10 min!`);
      
      // Mark emergency in Firebase
      await firebasePost(KAAPAN_DB_URL, KAAPAN_DB_KEY, `patients/${data.patientId}/emergencies`, {
        title: 'Medicine Not Acknowledged',
        description: `Patient did not confirm taking ${data.medicine} after multiple reminders (10+ minutes)`,
        timestamp: new Date().toISOString(),
        acknowledged: false,
        type: 'sms_no_response'
      });
      
      // Remove from pending
      pendingAcks.delete(messageId);
    }
  }
}

// Run check every minute
setInterval(checkPendingAcknowledgments, 60 * 1000);

// ========== TWILIO INCOMING SMS WEBHOOK ==========
app.post('/sms/incoming', async (req, res) => {
  const from = req.body.From;
  const body = (req.body.Body || '').trim().toUpperCase();
  
  console.log(`📨 Incoming SMS from ${from}: ${body}`);
  
  // Check if this is an SOS message
  if (body === 'SOS' || body === 'HELP' || body === 'EMERGENCY') {
    // Find patient by phone
    const patients = await firebaseGet(KAAPAN_DB_URL, KAAPAN_DB_KEY, 'patients');
    for (const [id, data] of Object.entries(patients || {})) {
      if (data.profile && data.profile.phone === from) {
        await firebasePost(KAAPAN_DB_URL, KAAPAN_DB_KEY, `patients/${id}/emergencies`, {
          title: 'SOS via SMS',
          description: `Patient sent SOS message via SMS: "${body}"`,
          timestamp: new Date().toISOString(),
          acknowledged: false,
          type: 'sms_sos'
        });
        console.log(`🆘 SOS from patient ${id}`);
        break;
      }
    }
  } else {
    // Any other reply is considered acknowledgment
    for (const [messageId, data] of pendingAcks.entries()) {
      if (data.phone === from) {
        console.log(`✅ Ack received from ${data.patientId} for ${data.medicine}`);
        pendingAcks.delete(messageId);
        break;
      }
    }
  }
  
  // Respond with TwiML
  res.type('text/xml');
  res.send('<Response></Response>');
});

// ========== SCHEDULED ROUTINE SMS ==========
async function sendScheduledRoutines() {
  try {
    const patients = await firebaseGet(KAAPAN_DB_URL, KAAPAN_DB_KEY, 'patients');
    if (!patients) return;
    
    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    
    for (const [patientId, patient] of Object.entries(patients)) {
      if (!patient.profile || !patient.profile.phone || !patient.routine || !patient.routine.items) continue;
      
      const items = Array.isArray(patient.routine.items) ? patient.routine.items : Object.values(patient.routine.items);
      const lang = patient.profile.language || 'english';
      
      for (const item of items) {
        // Check if the task time matches current time (with 1 minute tolerance)
        if (item.time === currentTime) {
          // Check if it's a medicine task
          if (item.category === 'medicine' || item.task.toLowerCase().includes('medicine') || item.task.includes('💊')) {
            // Find the medicine details
            const medicines = Array.isArray(patient.medicines) ? patient.medicines : Object.values(patient.medicines || {});
            for (const med of medicines) {
              await sendMedicineReminder(patientId, patient, med);
            }
          } else {
            // Regular routine task
            const message = SMS_MESSAGES[lang].routine(item.task, item.time);
            await sendSMS(patient.profile.phone, message);
          }
        }
      }
    }
  } catch (err) {
    console.error('Error in scheduled routines:', err);
  }
}

// Run every minute to check for scheduled tasks
cron.schedule('* * * * *', () => {
  sendScheduledRoutines();
});

// ========== VITALS MONITORING ==========
async function monitorVitals() {
  try {
    const vitals = await firebaseGet(ESP32_DB_URL, ESP32_DB_KEY, '/');
    if (!vitals) return;
    
    const temp = vitals.temperature || vitals.temp || null;
    const hr = vitals.heartRate || vitals.heart_rate || vitals.bpm || null;
    const spo2 = vitals.spo2 || vitals.SpO2 || null;
    const sos = vitals.sos || vitals.SOS || false;
    
    // Check for all patients if thresholds are exceeded
    const patients = await firebaseGet(KAAPAN_DB_URL, KAAPAN_DB_KEY, 'patients');
    if (!patients) return;
    
    for (const [patientId, patient] of Object.entries(patients)) {
      if (!patient.profile || !patient.profile.phone) continue;
      
      const lang = patient.profile.language || 'english';
      
      // SOS Alert
      if (sos) {
        await firebasePost(KAAPAN_DB_URL, KAAPAN_DB_KEY, `patients/${patientId}/emergencies`, {
          title: 'SOS Button Activated',
          description: 'SOS button was pressed on the monitoring device',
          timestamp: new Date().toISOString(),
          acknowledged: false,
          type: 'device_sos'
        });
      }
      
      // Temperature alert
      if (temp !== null && (temp < 35 || temp > 38)) {
        await firebasePost(KAAPAN_DB_URL, KAAPAN_DB_KEY, `patients/${patientId}/emergencies`, {
          title: 'Temperature Alert',
          description: `Temperature: ${temp}°C (${temp < 35 ? 'Below' : 'Above'} threshold)`,
          timestamp: new Date().toISOString(),
          acknowledged: false,
          type: 'vital_threshold'
        });
      }
      
      // Heart rate alert
      if (hr !== null && (hr < 50 || hr > 120)) {
        await firebasePost(KAAPAN_DB_URL, KAAPAN_DB_KEY, `patients/${patientId}/emergencies`, {
          title: 'Heart Rate Alert',
          description: `Heart Rate: ${hr} bpm (${hr < 50 ? 'Below' : 'Above'} threshold)`,
          timestamp: new Date().toISOString(),
          acknowledged: false,
          type: 'vital_threshold'
        });
      }
      
      // SpO2 alert
      if (spo2 !== null && spo2 < 90) {
        await firebasePost(KAAPAN_DB_URL, KAAPAN_DB_KEY, `patients/${patientId}/emergencies`, {
          title: 'Critical SpO2 Alert',
          description: `Blood Oxygen: ${spo2}% (Below 90% - Critical)`,
          timestamp: new Date().toISOString(),
          acknowledged: false,
          type: 'vital_threshold'
        });
      }
    }
  } catch (err) {
    console.error('Vitals monitoring error:', err);
  }
}

// Monitor vitals every 30 seconds
setInterval(monitorVitals, 30 * 1000);

// ========== API ENDPOINTS ==========

// Health check
app.get('/', (req, res) => {
  res.json({
    service: 'KAAPAN Healthcare Server',
    status: 'running',
    twilio: twilioClient ? 'connected' : 'not configured',
    timestamp: new Date().toISOString()
  });
});

// Manually send SMS (for testing)
app.post('/api/send-sms', async (req, res) => {
  const { to, message } = req.body;
  if (!to || !message) return res.status(400).json({ error: 'Missing to or message' });
  
  try {
    const result = await sendSMS(to, message);
    res.json({ success: true, sid: result.sid });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Send medicine reminder manually
app.post('/api/send-reminder', async (req, res) => {
  const { patientId } = req.body;
  if (!patientId) return res.status(400).json({ error: 'Missing patientId' });
  
  try {
    const patient = await firebaseGet(KAAPAN_DB_URL, KAAPAN_DB_KEY, `patients/${patientId}`);
    if (!patient) return res.status(404).json({ error: 'Patient not found' });
    
    const medicines = Array.isArray(patient.medicines) ? patient.medicines : Object.values(patient.medicines || {});
    for (const med of medicines) {
      await sendMedicineReminder(patientId, patient, med);
    }
    
    res.json({ success: true, message: 'Reminders sent' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get pending acknowledgments
app.get('/api/pending-acks', (req, res) => {
  const pending = [];
  for (const [id, data] of pendingAcks.entries()) {
    pending.push({ id, ...data });
  }
  res.json(pending);
});

// ========== TEST SMS ENDPOINT ==========
app.post('/send-test-sms', async (req, res) => {
  const { to, contactName, patientName } = req.body;
  
  if (!to || !contactName || !patientName) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  const message = `KAAPAN Healthcare: You have been added as an emergency contact for ${patientName}. You will receive notifications if an emergency is detected.`;
  
  try {
    const result = await sendSMS(to, message);
    console.log(`✅ Test SMS sent to ${contactName} (${to})`);
    res.json({ 
      success: true, 
      message: 'Test SMS sent successfully',
      sid: result.sid 
    });
  } catch (err) {
    console.error('Test SMS error:', err);
    res.status(500).json({ 
      error: 'Failed to send test SMS',
      details: err.message 
    });
  }
});

// ========== START SERVER ==========
app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════╗
║       🏥 KAAPAN Healthcare Server           ║
║       Running on port ${PORT}                   ║
╠══════════════════════════════════════════════╣
║  SMS Webhook: POST /sms/incoming             ║
║  Send SMS:    POST /api/send-sms             ║
║  Test SMS:    POST /send-test-sms            ║
║  Reminder:    POST /api/send-reminder        ║
║  Pending:     GET  /api/pending-acks         ║
╠══════════════════════════════════════════════╣
║  Twilio: ${twilioClient ? '✅ Connected' : '⚠️  Not configured (set env vars)'}       ║
╚══════════════════════════════════════════════╝
  `);
});
