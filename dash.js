import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import {
  getDatabase,
  ref,
  onValue,
  get,
  set,
  update,
} from "https://www.gstatic.com/firebasejs/9.22.0/firebase-database.js";

import {
  getAuth,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js";

// ================== FIREBASE CONFIG ==================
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

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// ================== DATABASE REFERENCES ==================
const bottleRef = ref(db, "Bottle"); // real-time sensor
const dailyRef = ref(db, "dailyIntake"); // daily intake for progress
const weeklyRef = ref(db, "dailyIntake"); // weekly intake for chart
const dailyGoalRef = ref(db, "dailyGoal");

// ================== ELEMENTS ==================
const elLevel = document.getElementById("level");
const elTemp = document.getElementById("temperature");
const elTurb = document.getElementById("turbidity");
const elLevelStatus = document.getElementById("levelStatus");
const elTempStatus = document.getElementById("tempStatus");
const elTurbStatus = document.getElementById("turbStatus");
const elLast = document.getElementById("lastUpdate");
const progressBar = document.getElementById("progressBar");
const progressText = document.getElementById("progressText");
const uvcBtn = document.getElementById("uvcBtn");
const uvcTimer = document.getElementById("uvcTimer");

// =========== User Name & Email ==========

const auth = getAuth();

onAuthStateChanged(auth, (user) => {
  if (user) {
    document.getElementById("userName").textContent =
      user.displayName || "User";
    document.getElementById("userEmail").textContent = user.email;
  } else {
    console.log("No user logged in");
  }
});

// ================== CONSTANTS ==================

let DAILY_GOAL = 4000; // ml

onValue(dailyGoalRef, (snapshot) => {
  if (snapshot.exists()) {
    const data = snapshot.val();
    DAILY_GOAL = data.goalML; // ml value
  }
});

// ================== Ultrasonic SENSOR UPDATE FUNCTIONS ==================

function updateLevel(volume) {
  elLevel.textContent = `${volume.toFixed(0)} ml`;
  const card = document.getElementById("card-level");
  if (volume >= 700) {
    card.style.background = "var(--safe)";
    elLevelStatus.textContent = "Full";
  } else if (volume >= 300) {
    card.style.background = "var(--medium)";
    elLevelStatus.textContent = "Medium";
  } else {
    card.style.background = "var(--danger)";
    elLevelStatus.textContent = "Low";
  }
}

// ================== Temperature SENSOR ============

function updateTemp(temp) {
  elTemp.textContent = `${temp.toFixed(1)} °C`;
  const card = document.getElementById("card-temperature");
  if (temp < 20) {
    elTempStatus.textContent = "Cold Water ❄️";
    card.style.background = "#d0f0fd";
  } else if (temp <= 35) {
    elTempStatus.textContent = "Normal Water🌿";
    card.style.background = "var(--safe)";
  } else {
    elTempStatus.textContent = "Hot Water🔥";
    card.style.background = "var(--danger)";
  }
}

// ================== Turbidity SENSOR ============

function updateTurbidity(turb) {
  elTurb.textContent = `${turb.toFixed(1)} NTU`;
  const card = document.getElementById("card-turbidity");
  if (turb < 10) {
    elTurbStatus.textContent = "Safe ✅";
    card.style.background = "var(--safe)";
  } else {
    elTurbStatus.textContent = "Unsafe ❌";
    card.style.background = "var(--danger)";
  }
}

// ================== DAILY PROGRESS FUNCTIONS ==================
function updateDailyProgress(consumed) {
  const percent = Math.min((consumed / DAILY_GOAL) * 100, 100);
  progressBar.style.width = percent + "%";

  if (percent < 30) progressBar.style.background = "red";
  else if (percent < 80) progressBar.style.background = "orange";
  else progressBar.style.background = "green";

  progressText.textContent = `${(consumed / 1000).toFixed(1)}L / ${(
    DAILY_GOAL / 1000
  ).toFixed(0)}L`;

  // ✅ When Goal Reached -> Show Popup
  if (consumed >= DAILY_GOAL) {
    const popup = document.getElementById("goalPopup");
    popup.style.display = "block";

    // 3 seconds later popup auto hide
    setTimeout(() => {
      popup.style.display = "none";
    }, 3000);
  }
}

// ================== UVC LIGHT CONTROL ==================

let countdownInterval;
let TurbVal;

uvcBtn.addEventListener("click", () => {
  if (TurbVal > 10) {
    uvcTimer.textContent = "Dirty Water.UVC can't purify.";
    uvcTimer.classList.add("big-status");
    return;
  }

  update(bottleRef, {
    LedStatus: true,
  });

  uvcBtn.disabled = true;
  uvcBtn.textContent = "UVC Running...";

  let timeLeft = 10;
  uvcTimer.textContent = "Sterilizing... " + timeLeft + "s remaining";
  uvcBtn.classList.remove("uvc-off");
  uvcBtn.classList.add("uvc-on");

  countdownInterval = setInterval(() => {
    timeLeft--;
    uvcTimer.textContent = "Sterilizing... " + timeLeft + "s remaining";

    if (timeLeft <= 0) {
      clearInterval(countdownInterval);

      update(bottleRef, {
        LedStatus: false,
      });

      uvcBtn.style.display = "none";

      document.getElementById("card-uvc").classList.add("purified");

      uvcTimer.textContent = "Water purified successfully ✅ Ready to Drink!";
      uvcTimer.classList.add("big-status");
    }
  }, 1000);
});
// ================== WEEKLY CHART ==================
const ctx = document.getElementById("weeklyChart");
const weeklyChart = new Chart(ctx, {
  type: "bar",
  data: {
    labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    datasets: [
      {
        label: "Daily Intake (ml)",
        data: [0, 0, 0, 0, 0, 0, 0],
        backgroundColor: "#1565c0",
      },
    ],
  },
  options: {
    responsive: true,
    scales: { y: { beginAtZero: true, max: 4000 } },
  },
});

onValue(weeklyRef, (snapshot) => {
  const data = snapshot.val();
  if (!data) return;

  const dayTotals = [0, 0, 0, 0, 0, 0, 0]; // Mon-Sun
  Object.keys(data).forEach((dateStr) => {
    const intake = data[dateStr].total || 0;
    const date = new Date(dateStr);
    const day = date.getDay(); // 0=Sun, 1=Mon,...
    const index = day === 0 ? 6 : day - 1;
    dayTotals[index] += intake;
  });

  weeklyChart.data.datasets[0].data = dayTotals;
  weeklyChart.options.scales.y.max = Math.max(...dayTotals, 4000); // auto-scale
  weeklyChart.update();
});

// ================== DAILY PROGRESS Bar==================
onValue(dailyRef, (snapshot) => {
  const data = snapshot.val();
  if (!data) {
    updateDailyProgress(0);
    return;
  }

  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  const todayStr = `${yyyy}-${mm}-${dd}`;

  const todayIntake = data[todayStr]?.total || 0;
  updateDailyProgress(todayIntake);
});

// ================== Count Drink water ==================

let waterPresent = false;
let drinkWater = 0;

function checkWaterLevel(level) {
  if (level > 220) {
    waterPresent = true;
    drinkWater = level;
  }

  if (level <= 210 && waterPresent) {
    showWaterModal();
    waterPresent = false; // reset
  }
}

// modal logic
function showWaterModal() {
  const modal = document.getElementById("waterModal");
  modal.style.display = "flex";

  const yesBtn = document.getElementById("modalYes");
  const noBtn = document.getElementById("modalNo");

  // remove previous listeners to avoid multiple triggers
  yesBtn.replaceWith(yesBtn.cloneNode(true));
  noBtn.replaceWith(noBtn.cloneNode(true));

  const newYes = document.getElementById("modalYes");
  const newNo = document.getElementById("modalNo");

  newYes.addEventListener("click", () => {
    modal.style.display = "none";
    addWaterIntake(drinkWater);
    drinkWater = 0;
  });

  newNo.addEventListener("click", () => {
    modal.style.display = "none";
  });
}

function addWaterIntake(amount) {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  const todayStr = `${yyyy}-${mm}-${dd}`;

  get(ref(db, `dailyIntake/${todayStr}/total`)).then((snapshot) => {
    const prev = snapshot.val() || 0;
    const newTotal = prev + amount;
    set(ref(db, `dailyIntake/${todayStr}`), { total: newTotal });
  });
}

// ================== REALTIME SENSOR DATA ==================

onValue(bottleRef, (snapshot) => {
  const data = snapshot.val();
  TurbVal = data.Turbidity || 0;
  if (!data) return;

  const volume = data.Volume || 0;
  updateLevel(volume);
  updateTemp(data.Temperature || 0);
  updateTurbidity(data.Turbidity || 0);
  checkWaterLevel(volume);
});

// ================== NAVIGATION ==================
document.getElementById("accessBtn").addEventListener("click", () => {
  window.location.href = "control.html";
});

// =========== User Manual ===============
document.querySelectorAll(".accordion-title").forEach((title) => {
  title.addEventListener("click", function () {
    const item = this.parentElement;

    // Close others (optional - remove if you want multiple open)
    document.querySelectorAll(".accordion-item").forEach((el) => {
      if (el !== item) {
        el.classList.remove("active");
      }
    });

    // Toggle current
    item.classList.toggle("active");
  });
});
