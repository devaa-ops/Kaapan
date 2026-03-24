// ========== KAAPAN Routine Generation Engine ==========

const ROUTINE_TEMPLATES = {
  diabetes: [
    { time: '06:00', task: 'Wake up - Check blood sugar level', category: 'health' },
    { time: '06:15', task: 'Drink warm water with lemon', category: 'diet' },
    { time: '06:30', task: 'Morning walk (30 minutes)', category: 'exercise' },
    { time: '07:00', task: 'MEDICINE_BEFORE_FOOD', category: 'medicine' },
    { time: '07:15', task: 'Healthy breakfast (low glycemic index)', category: 'diet' },
    { time: '07:45', task: 'MEDICINE_AFTER_FOOD', category: 'medicine' },
    { time: '10:00', task: 'Light healthy snack (nuts/fruits)', category: 'diet' },
    { time: '10:30', task: 'Check blood sugar if needed', category: 'health' },
    { time: '12:00', task: 'MEDICINE_BEFORE_FOOD', category: 'medicine' },
    { time: '12:30', task: 'Balanced lunch (fiber-rich, low sugar)', category: 'diet' },
    { time: '13:00', task: 'MEDICINE_AFTER_FOOD', category: 'medicine' },
    { time: '15:00', task: 'Afternoon snack (sugar-free)', category: 'diet' },
    { time: '17:00', task: 'Evening walk (20 minutes)', category: 'exercise' },
    { time: '17:30', task: 'Drink water - Stay hydrated', category: 'diet' },
    { time: '19:00', task: 'MEDICINE_BEFORE_FOOD', category: 'medicine' },
    { time: '19:15', task: 'Light dinner (avoid heavy carbs)', category: 'diet' },
    { time: '19:45', task: 'MEDICINE_AFTER_FOOD', category: 'medicine' },
    { time: '21:00', task: 'Check blood sugar', category: 'health' },
    { time: '21:30', task: 'Relaxation / Light stretching', category: 'exercise' },
    { time: '22:00', task: 'Sleep - Ensure 7-8 hours rest', category: 'health' }
  ],
  thyroid: [
    { time: '05:30', task: 'Wake up early', category: 'health' },
    { time: '05:45', task: 'Take thyroid medication (empty stomach)', category: 'medicine' },
    { time: '06:00', task: 'Drink warm water - Wait 45 min before eating', category: 'diet' },
    { time: '06:15', task: 'Light yoga / Neck exercises', category: 'exercise' },
    { time: '06:45', task: 'MEDICINE_BEFORE_FOOD', category: 'medicine' },
    { time: '07:00', task: 'Breakfast (iodine-rich food, avoid soy)', category: 'diet' },
    { time: '07:30', task: 'MEDICINE_AFTER_FOOD', category: 'medicine' },
    { time: '10:00', task: 'Healthy snack (selenium-rich: Brazil nuts)', category: 'diet' },
    { time: '12:00', task: 'MEDICINE_BEFORE_FOOD', category: 'medicine' },
    { time: '12:30', task: 'Balanced lunch', category: 'diet' },
    { time: '13:00', task: 'MEDICINE_AFTER_FOOD', category: 'medicine' },
    { time: '15:00', task: 'Afternoon snack', category: 'diet' },
    { time: '17:00', task: 'Evening exercise (moderate)', category: 'exercise' },
    { time: '19:00', task: 'MEDICINE_BEFORE_FOOD', category: 'medicine' },
    { time: '19:15', task: 'Dinner (avoid cruciferous vegetables raw)', category: 'diet' },
    { time: '19:45', task: 'MEDICINE_AFTER_FOOD', category: 'medicine' },
    { time: '21:00', task: 'Stress relief - Meditation', category: 'health' },
    { time: '22:00', task: 'Sleep - Maintain consistent schedule', category: 'health' }
  ],
  pregnancy: [
    { time: '06:30', task: 'Wake up gently', category: 'health' },
    { time: '06:45', task: 'Prenatal vitamins / Folic acid', category: 'medicine' },
    { time: '07:00', task: 'MEDICINE_BEFORE_FOOD', category: 'medicine' },
    { time: '07:15', task: 'Nutritious breakfast (iron & calcium-rich)', category: 'diet' },
    { time: '07:45', task: 'MEDICINE_AFTER_FOOD', category: 'medicine' },
    { time: '08:30', task: 'Gentle prenatal yoga / Walking', category: 'exercise' },
    { time: '10:00', task: 'Mid-morning snack (fruits/dry fruits)', category: 'diet' },
    { time: '10:30', task: 'Hydrate - Drink water/coconut water', category: 'diet' },
    { time: '12:00', task: 'MEDICINE_BEFORE_FOOD', category: 'medicine' },
    { time: '12:30', task: 'Balanced lunch (protein, veggies, grains)', category: 'diet' },
    { time: '13:00', task: 'MEDICINE_AFTER_FOOD', category: 'medicine' },
    { time: '14:00', task: 'Rest / Nap (30-45 min)', category: 'health' },
    { time: '15:30', task: 'Afternoon snack (healthy)', category: 'diet' },
    { time: '17:00', task: 'Evening walk (gentle, 15-20 min)', category: 'exercise' },
    { time: '18:00', task: 'Kegel exercises & breathing practice', category: 'exercise' },
    { time: '19:00', task: 'MEDICINE_BEFORE_FOOD', category: 'medicine' },
    { time: '19:15', task: 'Light dinner (easy to digest)', category: 'diet' },
    { time: '19:45', task: 'MEDICINE_AFTER_FOOD', category: 'medicine' },
    { time: '20:30', task: 'Warm milk with turmeric', category: 'diet' },
    { time: '21:00', task: 'Relaxation / Read / Gentle music', category: 'health' },
    { time: '21:30', task: 'Sleep - Ensure 8-9 hours rest', category: 'health' }
  ],
  heart_issues: [
    { time: '06:00', task: 'Wake up - Check blood pressure', category: 'health' },
    { time: '06:15', task: 'Warm water with honey', category: 'diet' },
    { time: '06:30', task: 'Light cardio walk (20 min, don\'t overexert)', category: 'exercise' },
    { time: '07:00', task: 'MEDICINE_BEFORE_FOOD', category: 'medicine' },
    { time: '07:15', task: 'Heart-healthy breakfast (oats, fruits)', category: 'diet' },
    { time: '07:45', task: 'MEDICINE_AFTER_FOOD', category: 'medicine' },
    { time: '09:00', task: 'Deep breathing exercises (10 min)', category: 'exercise' },
    { time: '10:00', task: 'Healthy snack (low sodium)', category: 'diet' },
    { time: '12:00', task: 'MEDICINE_BEFORE_FOOD', category: 'medicine' },
    { time: '12:30', task: 'Lunch (low fat, low salt, high fiber)', category: 'diet' },
    { time: '13:00', task: 'MEDICINE_AFTER_FOOD', category: 'medicine' },
    { time: '14:00', task: 'Rest period - Avoid stress', category: 'health' },
    { time: '15:00', task: 'Light snack (nuts/fruits)', category: 'diet' },
    { time: '16:00', task: 'Check blood pressure', category: 'health' },
    { time: '17:00', task: 'Gentle evening walk (15 min)', category: 'exercise' },
    { time: '18:00', task: 'Meditation / Stress management', category: 'health' },
    { time: '19:00', task: 'MEDICINE_BEFORE_FOOD', category: 'medicine' },
    { time: '19:15', task: 'Light dinner (avoid fried foods)', category: 'diet' },
    { time: '19:45', task: 'MEDICINE_AFTER_FOOD', category: 'medicine' },
    { time: '21:00', task: 'Relaxation - No screen time', category: 'health' },
    { time: '21:30', task: 'Check blood pressure before bed', category: 'health' },
    { time: '22:00', task: 'Sleep - 7-8 hours mandatory', category: 'health' }
  ]
};

const CATEGORY_ICONS = {
  health: '❤️',
  diet: '🍎',
  exercise: '🏃',
  medicine: '💊'
};

function generateRoutine(conditions, medicines) {
  if (!conditions || conditions.length === 0) {
    conditions = ['heart_issues']; // Default routine
  }
  
  // Use the primary condition's template as base
  const primaryCondition = conditions[0];
  let routine = [...(ROUTINE_TEMPLATES[primaryCondition] || ROUTINE_TEMPLATES.heart_issues)];
  
  // If multiple conditions, add unique items from other conditions
  if (conditions.length > 1) {
    for (let i = 1; i < conditions.length; i++) {
      const otherTemplate = ROUTINE_TEMPLATES[conditions[i]];
      if (otherTemplate) {
        for (const item of otherTemplate) {
          if (!item.task.includes('MEDICINE_') && 
              !routine.some(r => r.task === item.task || r.time === item.time)) {
            routine.push(item);
          }
        }
      }
    }
  }
  
  // Replace medicine placeholders with actual medicines
  const beforeFoodMeds = medicines ? medicines.filter(m => m.timing === 'before_food') : [];
  const afterFoodMeds = medicines ? medicines.filter(m => m.timing === 'after_food') : [];
  
  const finalRoutine = [];
  
  for (const item of routine) {
    if (item.task === 'MEDICINE_BEFORE_FOOD') {
      if (beforeFoodMeds.length > 0) {
        const medNames = beforeFoodMeds.map(m => `${m.name} ${m.dosage || ''}`).join(', ');
        finalRoutine.push({
          ...item,
          task: `💊 Take medicine (Before food): ${medNames}`
        });
      }
    } else if (item.task === 'MEDICINE_AFTER_FOOD') {
      if (afterFoodMeds.length > 0) {
        const medNames = afterFoodMeds.map(m => `${m.name} ${m.dosage || ''}`).join(', ');
        finalRoutine.push({
          ...item,
          task: `💊 Take medicine (After food): ${medNames}`
        });
      }
    } else {
      finalRoutine.push(item);
    }
  }
  
  // Sort by time
  finalRoutine.sort((a, b) => a.time.localeCompare(b.time));
  
  // Remove duplicate times
  const seen = new Set();
  const uniqueRoutine = finalRoutine.filter(item => {
    const key = item.time + item.task;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  
  return uniqueRoutine;
}

function renderRoutineList(routine, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  
  container.innerHTML = '';
  
  routine.forEach((item, index) => {
    const icon = CATEGORY_ICONS[item.category] || '📌';
    const div = document.createElement('div');
    div.className = 'routine-item';
    div.innerHTML = `
      <span class="time">${formatTime12h(item.time)}</span>
      <span>${icon}</span>
      <span class="task">${item.task}</span>
    `;
    container.appendChild(div);
  });
}

function formatTime12h(time24) {
  const [hours, minutes] = time24.split(':');
  const h = parseInt(hours);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${minutes} ${ampm}`;
}

// SMS message templates for different languages
const SMS_TEMPLATES = {
  english: {
    medicine_reminder: (med, timing) => `KAAPAN Reminder: Time to take ${med} (${timing}). Please reply OK to confirm.`,
    followup: (med) => `KAAPAN URGENT: You haven't confirmed taking ${med}. Please reply to confirm. If you need help, reply SOS.`,
    emergency: `KAAPAN EMERGENCY: Patient has not responded to medication reminders. Immediate attention needed.`,
    routine: (task, time) => `KAAPAN (${time}): ${task}`,
    sos_alert: `KAAPAN ALERT: SOS button activated! Emergency services have been notified.`
  },
  tamil: {
    medicine_reminder: (med, timing) => `KAAPAN நினைவூட்டல்: ${med} மருந்து எடுக்க நேரம் (${timing}). உறுதிப்படுத்த OK பதில் அனுப்புங்கள்.`,
    followup: (med) => `KAAPAN அவசரம்: ${med} மருந்து எடுத்ததை உறுதிப்படுத்தவில்லை. பதில் அனுப்புங்கள்.`,
    emergency: `KAAPAN அவசரநிலை: நோயாளி மருந்து நினைவூட்டலுக்கு பதிலளிக்கவில்லை.`,
    routine: (task, time) => `KAAPAN (${time}): ${task}`,
    sos_alert: `KAAPAN எச்சரிக்கை: SOS பட்டன் அழுத்தப்பட்டது! அவசர சேவைகளுக்கு தெரிவிக்கப்பட்டது.`
  },
  hindi: {
    medicine_reminder: (med, timing) => `KAAPAN रिमाइंडर: ${med} दवा लेने का समय (${timing})। पुष्टि के लिए OK जवाब दें।`,
    followup: (med) => `KAAPAN जरूरी: ${med} दवा लेने की पुष्टि नहीं हुई। कृपया जवाब दें।`,
    emergency: `KAAPAN आपातकाल: मरीज ने दवा रिमाइंडर का जवाब नहीं दिया।`,
    routine: (task, time) => `KAAPAN (${time}): ${task}`,
    sos_alert: `KAAPAN अलर्ट: SOS बटन दबाया गया! आपातकालीन सेवाओं को सूचित किया गया।`
  }
};
