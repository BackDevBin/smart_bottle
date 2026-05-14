import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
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
const auth = getAuth(app);

const loginForm = document.getElementById("loginForm");
const loginBtn = document.getElementById("loginBtn");
const errorMsg = document.getElementById("errorMsg");

function showError(text) {
  errorMsg.textContent = text;
  errorMsg.className = "msg error";
}

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginBtn.disabled = true;
  showError("");

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  try {
    await signInWithEmailAndPassword(auth, email, password);

    // Login success → redirect to dashboard
    window.location.href = "dashboard.html";
  } catch (error) {
    console.log(error.code);

    if (error.code === "auth/user-not-found")
      showError("No account found with this email.");
    else if (error.code === "auth/wrong-password")
      showError("Incorrect password.");
    else if (error.code === "auth/invalid-email")
      showError("Invalid email format.");
    else showError("Login failed. Try again.");

    loginBtn.disabled = false;
  }
});
