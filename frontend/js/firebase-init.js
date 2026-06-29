import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { 
  getAuth, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  sendEmailVerification, 
  sendPasswordResetEmail, 
  onAuthStateChanged, 
  signOut, 
  updatePassword,
  setPersistence, 
  browserLocalPersistence, 
  browserSessionPersistence 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// Your web app's Firebase configuration
// REPLACE WITH YOUR ACTUAL FIREBASE CONFIG FOR PRODUCTION
const firebaseConfig = {
  apiKey: "AIzaSyAUZoSbTmVm2nGYlP0hmz4s2iejwYqHJvg",
  authDomain: "notes-hub-4a76c.firebaseapp.com",
  projectId: "notes-hub-4a76c",
  storageBucket: "notes-hub-4a76c.firebasestorage.app",
  messagingSenderId: "59071399299",
  appId: "1:59071399299:web:18eb34ef41859454ea62b6",
  measurementId: "G-R5NFJ0S4XC"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

export { 
  auth, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  sendEmailVerification, 
  sendPasswordResetEmail, 
  onAuthStateChanged, 
  signOut, 
  updatePassword,
  setPersistence, 
  browserLocalPersistence, 
  browserSessionPersistence 
};
