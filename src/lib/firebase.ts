// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration, based on the working build log
const firebaseConfig = {
  apiKey: "AIzaSyDY9SIzAE-pwYR3KLQiqBOXhZEhCJ9ouDk",
  appId: "1:794925007591:web:1844a603d92c777c8f5842",
  authDomain: "ivoirconnect-gan53.firebaseapp.com",
  messagingSenderId: "794925007591",
  projectId: "ivoirconnect-gan53",
  storageBucket: "ivoirconnect-gan53.appspot.com",
};


// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

export { app, auth, db, storage, firebaseConfig };
