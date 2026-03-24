# 🏥 KAAPAN - Smart Healthcare Platform

A comprehensive healthcare monitoring and management platform with dual dashboards for patients and hospitals.

## 📁 Project Structure

```
KAAPAN/
├── index.html                  # Landing page with Patient & Hospital login
├── register.html               # Patient registration (multi-step form)
├── patient-dashboard.html      # Patient dashboard with vitals, routine, etc.
├── hospital-dashboard.html     # Hospital dashboard to view patient records
├── css/
│   └── style.css              # Complete styling with dark/light mode
├── js/
│   ├── theme.js               # Dark/light mode toggle
│   ├── firebase-config.js     # Firebase configuration & helpers
│   ├── routines.js            # Routine generation engine
│   ├── patient-register.js    # Registration form logic
│   ├── patient-dashboard.js   # Patient dashboard logic
│   └── hospital-dashboard.js  # Hospital dashboard logic
├── server/
│   ├── package.json           # Node.js dependencies
│   └── server.js              # Twilio SMS backend server
└── README.md
```

## ✨ Features

### General
- **Dark/Light Mode** - Toggle between dark and light themes (preference saved)
- **Professional UI** - Clean, modern design with KAAPAN logo
- **Responsive Design** - Works on desktop, tablet, and mobile devices

### Patient Dashboard
- **Real-time Vitals** - Temperature, ECG, Heart Rate, SpO2 from ESP32 device
- **SOS Alerts** - Instant emergency detection from device SOS button
- **Daily Routine** - AI-generated personalized routines based on medical conditions
- **Custom Routines** - Create and edit your own schedule
- **24-Hour Reset** - Routine automatically resets daily
- **Medical History** - Upload and view PDF medical records (displayed in dashboard)
- **Google Maps** - Live location with nearby hospital search (shows default map if device not paired)
- **Emergency Alerts** - Vital threshold monitoring and notifications
- **Emergency Contacts** - Add/manage emergency contact numbers with test SMS
- **SMS Notifications** - Routine reminders via Twilio (English, Tamil, Hindi)
- **Medicine Acknowledgment** - Reply to confirm medication intake
- **Unique Patient ID** - Shareable ID for hospital access

### Hospital Dashboard
- **Patient Search** - Look up patients by unique KAAPAN ID
- **Live Vitals View** - Real-time patient vital monitoring
- **Medical Records** - Access complete medical history and PDF documents
- **Conditions & Medicines** - View all patient medical conditions and prescriptions
- **Emergency History** - Review all past emergency alerts
- **Patient Location** - View patient location on Google Maps

### SMS Features (Twilio)
- Routine reminders sent at scheduled times
- Medicine reminders requiring acknowledgment
- 5-minute follow-up if no reply
- Emergency notification if still no response after 10 minutes
- Multi-language support (English, Tamil, Hindi)
- SOS via SMS reply

## 🔧 Setup

### Frontend (No build required)
1. Open `index.html` in a browser, or use a local server:
   ```bash
   # Using Python
   python -m http.server 8080
   
   # Using Node.js
   npx serve .
   ```

### Backend (Twilio SMS Server)
1. Navigate to the server directory:
   ```bash
   cd server
   npm install
   ```

2. Set environment variables:
   ```bash
   # Windows
   set TWILIO_ACCOUNT_SID=your_account_sid
   set TWILIO_AUTH_TOKEN=your_auth_token
   set TWILIO_PHONE=+1XXXXXXXXXX
   
   # Linux/Mac
   export TWILIO_ACCOUNT_SID=your_account_sid
   export TWILIO_AUTH_TOKEN=your_auth_token
   export TWILIO_PHONE=+1XXXXXXXXXX
   ```

3. Start the server:
   ```bash
   npm start
   ```

4. Configure Twilio Webhook:
   - Go to Twilio Console → Phone Numbers → Your Number
   - Set SMS webhook to: `https://your-server.com/sms/incoming`

## 🔑 Firebase Databases

### Kaapan Main DB (Users, Routines, Medical History)
- URL: `https://kaapan-78013-default-rtdb.firebaseio.com`
- Stores: Patient profiles, medical conditions, medicines, routines, emergencies

### ESP32 Health Sensor DB (Vitals & Location)
- URL: `https://esp32-health-258a1-default-rtdb.firebaseio.com`
- Reads: Temperature, ECG, Heart Rate, SpO2, SOS, GPS Location

## 🗺️ Google Maps
- API Key configured for nearby hospital search
- Shows patient live location from ESP32 device
- Displays nearby hospitals with ratings and status

## 📱 Medical Conditions Supported
- 🩸 Diabetes
- 🦋 Thyroid
- 🤰 Pregnancy
- ❤️ Heart Issues

## ⚠️ Vital Thresholds
| Vital | Low (Danger) | Normal | High (Danger) |
|-------|-------------|--------|---------------|
| Temperature | < 35°C | 36.1 - 37.2°C | > 38°C |
| Heart Rate | < 50 bpm | 60 - 100 bpm | > 120 bpm |
| SpO2 | < 90% | 95 - 100% | N/A |

## 🌐 Languages
- English
- Tamil (தமிழ்)
- Hindi (हिन्दी)

---
Built with ❤️ by KAAPAN Healthcare
