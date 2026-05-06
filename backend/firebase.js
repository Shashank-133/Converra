// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyC6_ra12BP-QZTw7NIwxudBoSN2JKIydVY",
  authDomain: "meet-6418c.firebaseapp.com",
  projectId: "meet-6418c",
  storageBucket: "meet-6418c.firebasestorage.app",
  messagingSenderId: "136207018977",
  appId: "1:136207018977:web:e047ac924499679009c0a0",
  measurementId: "G-69RYVMFY97"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);