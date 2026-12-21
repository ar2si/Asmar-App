import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDL-NIhyZc_eiRxxG4aN9y-xcTlV5HVQEQ",
  authDomain: "asmar-app.firebaseapp.com",
  projectId: "asmar-app",
  storageBucket: "asmar-app.firebasestorage.app",
  messagingSenderId: "726324281908",
  appId: "1:726324281908:web:553b57af3f0698e4e28061",
  measurementId: "G-EPP9C907QD"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
