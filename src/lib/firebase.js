// src/lib/firebase.js
import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import { getAuth } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBp4_SCK5DzscVFDcufN65nt3IGVp3ZQHw",
  authDomain: "esp-firebase-demo-81e29.firebaseapp.com",
  databaseURL: "https://esp-firebase-demo-81e29-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "esp-firebase-demo-81e29",
  storageBucket: "esp-firebase-demo-81e29.firebasestorage.app",
  messagingSenderId: "413685013585",
  appId: "1:413685013585:web:a45e7470a82b2e5b45ec70"
};

// Inisialisasi Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);

export { app, db, auth };