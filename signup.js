// signup.js (type="module")
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  updateProfile,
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

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// DOM
const signupForm = document.getElementById("signupForm");
const signupBtn = document.getElementById("signupBtn");
const msg = document.getElementById("msg");

function showMessage(text, type = "success") {
  msg.textContent = text;
  msg.className = "msg " + (type === "error" ? "error" : "success");
}

// handle signup
signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  signupBtn.disabled = true;
  showMessage("", ""); // clear

  const fullName = document.getElementById("fullName").value.trim();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  if (!fullName) {
    showMessage("Full name is required", "error");
    signupBtn.disabled = false;
    return;
  }

  if (password.length < 6) {
    showMessage("Password must be at least 6 characters", "error");
    signupBtn.disabled = false;
    return;
  }

  try {
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );
    // Update display name
    await updateProfile(userCredential.user, { displayName: fullName });

    showMessage("Account created! Redirecting...", "success");

    // optional: send email verification here (use sendEmailVerification)
    // redirect to login or dashboard after short delay
    setTimeout(() => {
      window.location.href = "login.html";
    }, 1200);
  } catch (error) {
    // handle common errors gracefully
    console.error("Signup error", error);
    let message = "Signup failed. Try again.";

    if (error.code === "auth/email-already-in-use")
      message = "Email already in use.";
    else if (error.code === "auth/invalid-email")
      message = "Invalid email address.";
    else if (error.code === "auth/weak-password")
      message = "Weak password (min 6 chars).";

    showMessage(message, "error");
    signupBtn.disabled = false;
  }
});

// optional: monitor auth state (useful during development)
onAuthStateChanged(auth, (user) => {
  if (user) {
    console.log("User signed in:", user.email);
  } else {
    // user signed out
  }
});
