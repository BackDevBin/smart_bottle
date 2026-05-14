// ========== FIREBASE SETUP ==========
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import {
  getDatabase,
  ref,
  get,
  set,
  onValue,
  update,
} from "https://www.gstatic.com/firebasejs/9.22.0/firebase-database.js";

import {
  getAuth,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBI9-XNpiKB6jtqBJstAR0WLLFITS1LeXY",
  authDomain: "waterdemo-22f39.firebaseapp.com",
  databaseURL:
    "https://waterdemo-22f39-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "waterdemo-22f39",
  storageBucket: "waterdemo-22f39.firebasestorage.app",
  messagingSenderId: "897796160085",
  appId: "1:897796160085:web:ec5e4c1a234ebe5be8f2dc",
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const dailyGoalRef = ref(db, "dailyGoal");

//========== daliy drink water data =====

const today = new Date();
const todayStr = today.toISOString().split("T")[0];

const todayRef = ref(db, "dailyIntake/" + todayStr);

onValue(todayRef, (snapshot) => {
  const data = snapshot.val();
  const todayIntake = data?.total || 0;

  console.log("Today's Intake:", todayIntake);
});

// ========== HELPER: DATE FORMAT ==========
function formatDate(input) {
  // input = "2025-11-05"
  return input;
}

// ======== CUSTOM POPUP FUNCTION ========
function showAlert(title, message, icon = "❌") {
  const alertBox = document.getElementById("customAlert");
  document.getElementById("alertTitle").innerText = title;
  document.getElementById("alertMessage").innerText = message;
  document.getElementById("alertIcon").innerText = icon;
  alertBox.classList.remove("hidden");
}

//
function closeAlert() {
  document.getElementById("customAlert").classList.add("hidden");
}

//
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("alertOk").addEventListener("click", closeAlert);
});

// ========== ADD WATER ==========
async function addWaterDB(date, amount) {
  const path = ref(db, `dailyIntake/${date}`);
  const snap = await get(path);
  const current = snap.exists() ? snap.val().total : 0;
  const updated = current + amount;
  await set(path, { total: updated });
  showAlert("✅ Water Added!", `Total: ${updated} ml`, "✅");
}

// ========== REMOVE WATER ==========
async function removeWaterDB(date, amount) {
  const path = ref(db, `dailyIntake/${date}`);
  const snap = await get(path);
  const current = snap.exists() ? snap.val().total : 0;
  const updated = Math.max(current - amount, 0);
  await set(path, { total: updated });
  showAlert("❌ Water Removed!", `Total: ${updated} ml`, "❌");
}

// ========== EVENT LISTENERS ==========
document.getElementById("addWater").addEventListener("click", () => {
  const date = document.getElementById("manualDate").value;
  const qty = parseInt(document.getElementById("manualQty").value);
  if (!date || !qty)
    return showAlert("⚠️ Error", "Please enter date and quantity!");
  addWaterDB(formatDate(date), qty);
});

document.getElementById("removeWater").addEventListener("click", () => {
  const date = document.getElementById("manualDate").value;
  const qty = parseInt(document.getElementById("manualQty").value);
  if (!date || !qty)
    return showAlert("⚠️ Error", "Please enter date and quantity!");
  removeWaterDB(formatDate(date), qty);
});

// ===== NAVIGATION BACK =====
document
  .getElementById("backBtn")
  .addEventListener("click", () => (window.location.href = "dashboard.html"));

// ==== Logout =========

const auth = getAuth();

document.getElementById("logoutBtn").addEventListener("click", () => {
  signOut(auth)
    .then(() => {
      window.location.href = "login.html";
    })
    .catch((error) => {
      console.error("Logout Failed:", error);
      alert("Logout failed. Try again!");
    });
});

// =========== User Name & Email ==========

onAuthStateChanged(auth, (user) => {
  if (user) {
    document.getElementById("userName").textContent =
      user.displayName || "User";
    document.getElementById("userEmail").textContent = user.email;
  } else {
    console.log("No user logged in");
  }
});

//========= Buzzer Call function ====

const bottleRef = ref(db, "Bottle");

function runBuzzerFor10Seconds() {
  update(bottleRef, {
    BuzzerStatus: true,
  });

  setTimeout(() => {
    update(bottleRef, {
      BuzzerStatus: false,
    });
  }, 5000);
}

function runBuzzerOff() {
  update(bottleRef, {
    BuzzerStatus: false,
  });
}

function runLedOff() {
  update(bottleRef, {
    LedStatus: false,
  });
}

// ========= Alarm and Goal JS =========

// ====== Audio ======
const alarmAudio = new Audio("alarm.mp3");
alarmAudio.loop = true; // keep playing until stopped
let currentAlarmPlaying = false; // track if alarm audio is playing

// ====== Elements ======
const customSettings = document.getElementById("customSettings");
const startBtn = document.getElementById("startBtn");
const stopCurrentBtn = document.getElementById("stopCurrentBtn");
const stopAllBtn = document.getElementById("stopAllBtn");
const statusText = document.getElementById("status");
const countdownText = document.getElementById("countdown");

let alarms = []; // All scheduled alarms
let currentAlarmTimeout = null;

// ====== Toggle Default / Custom ======
function toggleMode() {
  const mode = document.querySelector('input[name="mode"]:checked')?.value;
  if (mode === "custom") {
    customSettings.style.display = "block";
  } else {
    customSettings.style.display = "none";
  }
}

// Attach toggleMode to radio buttons
document.querySelectorAll('input[name="mode"]').forEach((radio) => {
  radio.addEventListener("change", toggleMode);
});

// ====== Helper: Convert HH:MM to Date ======
function parseTime(timeStr) {
  const [hours, minutes] = timeStr.split(":").map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date;
}

// ====== Schedule an individual alarm ======
function scheduleAlarm(time, label) {
  const now = new Date();
  let delay = time - now;
  if (delay <= 0) return; // skip past time

  const timeout = setTimeout(() => {
    // Play audio continuously
    alarmAudio.play().catch((err) => console.log("Audio play error:", err));
    currentAlarmPlaying = true;
    runBuzzerFor10Seconds();
    // Update status text
    statusText.innerText = "Time to drink water!";

    // Remove this alarm from array
    alarms = alarms.filter((a) => a.timeout !== timeout);
    currentAlarmTimeout = null; // no current timeout
  }, delay);

  alarms.push({ timeout, label });
  currentAlarmTimeout = timeout; // store latest timeout for stopCurrent

  // Update countdown
  updateCountdown();
}

// ====== Update countdown ======
function updateCountdown() {
  if (!alarms.length) {
    countdownText.innerText = "";
    return;
  }

  const nextAlarm = alarms[0];
  const now = new Date();
  let remaining = 0;

  // Calculate remaining time
  try {
    remaining =
      new Date(nextAlarm.timeout._idleStart + nextAlarm.timeout._idleTimeout) -
      now;
  } catch (e) {
    remaining = 0;
  }

  if (remaining > 0) {
    const hours = Math.floor(remaining / (1000 * 60 * 60));
    const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((remaining % (1000 * 60)) / 1000);
    countdownText.innerText = `Next alarm in: ${hours}h ${minutes}m ${seconds}s`;
    setTimeout(updateCountdown, 1000);
  } else {
    countdownText.innerText = "";
  }
}

//======== Defult Goal Setup ==========

// Default Goal = 4 Liter
function setDefaultGoal() {
  const defaultGoal = 4; // 4 Liter

  set(dailyGoalRef, {
    goalLiter: defaultGoal,
    goalML: defaultGoal * 1000,
  })
    .then(() => {
      console.log("Default goal set to 4L");
    })
    .catch((error) => {
      console.error("Error setting default goal:", error);
    });
}

//======== custom goal setup ===========

function setCustomGoal(inputML) {
  // Convert ML to Liter
  const literValue = inputML / 1000;

  set(dailyGoalRef, {
    goalLiter: literValue,
    goalML: inputML,
  })
    .then(() => {
      console.log("Custom goal set successfully");
    })
    .catch((error) => {
      console.error("Error setting custom goal:", error);
    });
}

// ====== Default Alarm: 5 times 6AM-12AM ======
function setDefaultAlarms() {
  clearAlarms();

  setDefaultGoal();

  const startHour = 6;
  const endHour = 24;
  const totalAlarms = 5;
  const interval = ((endHour - startHour) * 60) / (totalAlarms - 1); // in minutes

  for (let i = 0; i < totalAlarms; i++) {
    const alarmTime = new Date();
    alarmTime.setHours(startHour, 0, 0, 0);
    alarmTime.setMinutes(alarmTime.getMinutes() + i * interval);
    scheduleAlarm(alarmTime, `Default Alarm ${i + 1}`);
  }

  statusText.innerText = "Default alarms set (5 times today)";
}

// ====== Custom Alarm ======
function setCustomAlarms() {
  clearAlarms();
  const inputValue = document.getElementById("customGoal").value;
  const startTimeStr = document.getElementById("customStart").value;
  const intervalMinutes = parseInt(
    document.getElementById("customInterval").value,
  );
  const dailyGoal = parseInt(document.getElementById("customGoal").value);

  if (inputValue && inputValue >= 1500 && inputValue <= 4000) {
    setCustomGoal(parseInt(inputValue));
  } else {
    statusText.innerText = "Please enter valid amount (1500ml - 4000ml)";
    return;
  }

  if (!startTimeStr || !intervalMinutes || !dailyGoal) {
    statusText.innerText = "Please fill in all inputs";
    return;
  }

  let alarmTime = parseTime(startTimeStr);
  const endTime = new Date();
  endTime.setHours(24, 0, 0, 0); // 12AM

  let count = 1;
  while (alarmTime < endTime) {
    scheduleAlarm(alarmTime, `Custom Alarm ${count} - Goal: ${dailyGoal}ml`);
    alarmTime = new Date(alarmTime.getTime() + intervalMinutes * 60 * 1000);
    count++;
  }

  statusText.innerText = `Custom alarms set every ${intervalMinutes} minutes`;
}

// ====== Stop current alarm ======
function stopCurrentAlarm() {
  // Stop audio if playing
  if (currentAlarmPlaying) {
    alarmAudio.pause();
    alarmAudio.currentTime = 0;
    currentAlarmPlaying = false;
    statusText.innerText = "Current alarm stopped";
  }
  // Clear the next scheduled timeout if exists
  else if (currentAlarmTimeout) {
    clearTimeout(currentAlarmTimeout);
    currentAlarmTimeout = null;
    statusText.innerText = "Current alarm cleared before triggering";
  } else {
    statusText.innerText = "No current alarm active";
  }
}

// ====== Stop all alarms ======
function clearAlarms() {
  alarms.forEach((a) => clearTimeout(a.timeout));
  alarms = [];
  currentAlarmTimeout = null;

  // Stop audio if playing
  if (currentAlarmPlaying) {
    alarmAudio.pause();
    alarmAudio.currentTime = 0;
    currentAlarmPlaying = false;
  }

  runBuzzerOff();
  runLedOff();
  countdownText.innerText = "";
  statusText.innerText = "All alarms stopped";
}

// ====== Button events ======
startBtn.addEventListener("click", () => {
  const mode = document.querySelector('input[name="mode"]:checked')?.value;
  if (mode === "custom") {
    setCustomAlarms();
  } else {
    setDefaultAlarms();
  }
});

stopCurrentBtn.addEventListener("click", stopCurrentAlarm);
stopAllBtn.addEventListener("click", clearAlarms);

// ====== Initial State ======
customSettings.style.display = "none";
