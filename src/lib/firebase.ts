// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  "projectId": "ivoirconnect-gan53",
  "appId": "1:794925007591:web:1844a603d92c777c8f5842",
  "storageBucket": "ivoirconnect-gan53.appspot.com",
  "apiKey": "AIzaSyDY9SIzAE-pwYR3KLQiqBOXhZEhCJ9ouDk",
  "authDomain": "ivoirconnect-gan53.firebaseapp.com",
  "messagingSenderId": "794925007591",
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const storageBucket = firebaseConfig.storageBucket;


export { app, auth, db, storageBucket };
