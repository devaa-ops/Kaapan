# KAAPAN - Quick Testing Guide for New Features

## 🌓 Dark/Light Mode Testing

### Test Steps:
1. Open `index.html` in browser
2. Look for 🌙 button in top-right corner
3. Click it - page should smoothly transition to dark mode
4. Icon should change to ☀️
5. Navigate to registration or dashboard - theme should persist
6. Refresh page - theme should remain dark
7. Click toggle again to return to light mode

### Expected Behavior:
- Instant theme change (no page reload)
- All elements change color (backgrounds, text, borders, cards)
- Smooth 0.3s transition animation
- Theme persists across page navigation
- LocalStorage saves preference

---

## 🗺️ Map Default Display Testing

### Test Steps:
1. Open `patient-dashboard.html` (without ESP32 device connected)
2. Navigate to "Location & Hospitals" section
3. Map should load immediately showing New Delhi area
4. No blank/broken map display
5. If device data available, map updates to patient location

### Expected Behavior:
- Map loads on page open (not waiting for device data)
- Default center: New Delhi (28.6139, 77.2090)
- Zoom level: 14
- Map is interactive (pan, zoom work)
- Hospital markers appear if nearby hospitals found

---

## 📄 PDF Display Testing

### Test Steps:
1. Register a new patient with PDF medical history
2. Login to patient dashboard
3. Navigate to "Medical History" section
4. PDF should display in iframe viewer
5. Test upload new PDF functionality

### Expected Behavior:
- Uploaded PDF displays immediately after registration
- PDF is scrollable within iframe
- "No PDF" message shows if no upload
- Console logs show "Loading PDF from medical history"
- Upload button works to replace PDF

### Testing Without Registration:
1. Open browser console (F12)
2. Run: `localStorage.setItem('kaapan_user', JSON.stringify({type:'patient', uniqueId:'KPTEST01'}))`
3. Manually add test PDF to Firebase: `patients/KPTEST01/medicalHistory/pdf`
4. Refresh dashboard - PDF should load

---

## 📱 Emergency Contact Testing

### Test Steps:
1. Open patient dashboard
2. Navigate to "Settings" section
3. Scroll to "Emergency Contact Numbers"
4. Enter test phone number (e.g., +919876543210)
5. Enter contact name (e.g., "John Doe")
6. Click "Add Contact"

### Expected Behavior:
- Contact appears in list immediately
- Test SMS sends to provided number
- Success toast: "Emergency contact added! Test SMS sent to [name]"
- Contact shows: name, phone, remove button
- Server console logs: "✅ Test SMS sent to [name]"

### SMS Server Testing (if Twilio not configured):
- Server shows mock message: `📱 [SMS MOCK] To: +919876543210 | Message: KAAPAN Healthcare...`
- Contact still saves to Firebase
- Warning toast may appear about SMS server

### Remove Contact Test:
1. Click "Remove" button on a contact
2. Confirm dialog appears
3. Contact disappears from list
4. Success toast: "Emergency contact removed"

---

## 🎨 Professional UI Testing

### Visual Inspection:
1. **Logo**: Look for SVG medical cross logo on index.html (not emoji)
2. **Clean Headers**: Registration steps should say "Step 1: Personal Information" (not "📋 Step 1...")
3. **Buttons**: "Sign In" instead of "🔐 Sign In"
4. **Consistent Colors**: Blue theme throughout (#0077B6)

### Typography Check:
- Headers use Inter/Poppins font
- Text is readable in both light and dark modes
- No overly decorative emojis in body text

---

## 🔧 Complete Feature Test Flow

### New Patient Registration:
1. Open `index.html`
2. Toggle to dark mode
3. Click "Register Now" under Patient Login
4. **Step 1**: Fill personal info
   - Name: Test Patient
   - Email: test@kaapan.com
   - Phone: +919876543210
   - Age: 30, Gender: Male, Language: English
5. **Step 2**: Select "Diabetes" condition
   - Add medicine: Metformin, 500mg, Before Food
6. **Step 3**: Upload a test PDF (any PDF < 5MB)
7. **Step 4**: Review routine (auto-generated)
8. Complete registration
9. Note the unique ID (e.g., KP123456)

### Dashboard Testing:
1. Login with email and password
2. **Overview Section**:
   - Check vitals cards (should show "--" if no device)
   - Check routine progress bar
3. **Vitals Section**:
   - Monitor real-time updates (if ESP32 connected)
   - Check ECG animation
4. **Medical History**:
   - Verify uploaded PDF displays
5. **Location**:
   - Map should load with default location
6. **Settings**:
   - Add emergency contact
   - Check for test SMS
   - Toggle language setting
   - Test theme toggle (should work here too)

---

## 🐛 Common Issues & Solutions

### Issue: Dark mode not persisting
**Solution**: Check browser localStorage - should have `theme: "dark"` entry

### Issue: Map not loading
**Solution**: 
- Check Google Maps API key is valid
- Open browser console for errors
- Verify `initMap()` is called

### Issue: PDF not displaying
**Solution**:
- Check browser console for PDF path
- Verify PDF was saved to Firebase (check Database in Firebase Console)
- Try re-uploading PDF

### Issue: Test SMS not sending
**Solution**:
- Check backend server is running: `cd server && npm start`
- Verify Twilio credentials in server.js
- Check server console for error messages
- If Twilio not configured, server will show mock message (this is OK for testing)

### Issue: Emergency contact not saving
**Solution**:
- Check browser console for Firebase errors
- Verify user is logged in (localStorage has `kaapan_user`)
- Check network tab - should see Firebase PATCH request

---

## 📊 Browser DevTools Debugging

### Useful Console Commands:

```javascript
// Check theme
localStorage.getItem('theme')

// Check logged in user
JSON.parse(localStorage.getItem('kaapan_user'))

// Force dark mode
document.documentElement.setAttribute('data-theme', 'dark')

// Check patient data
console.log(patientData)

// Check emergency contacts
console.log(patientData.emergencyContacts)
```

### Network Tab Checks:
- Firebase GET requests should return 200 status
- Firebase PATCH/PUT should return 200 with JSON response
- SMS API calls should reach `http://localhost:3000/send-test-sms`

---

## ✅ Quick Validation Checklist

Before considering testing complete, verify:

- [ ] Theme toggle works on all 4 pages (index, register, patient-dash, hospital-dash)
- [ ] Logo displays on landing page
- [ ] Emojis cleaned from headings
- [ ] Map loads without device connection
- [ ] PDF displays in medical history section
- [ ] Emergency contact form accepts input
- [ ] Test SMS triggered on contact add
- [ ] Contact list displays saved contacts
- [ ] Remove contact button works
- [ ] Dark mode colors look correct (backgrounds, text, borders)
- [ ] Forms work in both light and dark modes
- [ ] No console errors in browser

---

## 🚀 Server Setup Reminder

For full SMS testing, start the backend server:

```bash
cd server
npm install
npm start
```

Server should show:
```
╔══════════════════════════════════════════════╗
║       🏥 KAAPAN Healthcare Server           ║
║       Running on port 3000                  ║
╠══════════════════════════════════════════════╣
║  Test SMS:    POST /send-test-sms           ║
║  Twilio: ⚠️  Not configured (set env vars) ║
╚══════════════════════════════════════════════╝
```

---

## 📖 Additional Resources

- Firebase Console: https://console.firebase.google.com/
- Google Maps API: https://console.cloud.google.com/
- Twilio Console: https://console.twilio.com/
- Project README: See README.md for setup instructions
- Implementation Details: See IMPROVEMENTS.md
