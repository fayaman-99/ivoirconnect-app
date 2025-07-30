
// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  "projectId": "ivoirconnect-gan53",
  "appId": "1:794925007591:web:1844a603d92c777c8f5842",
  "storageBucket": "ivoirconnect-gan53.appspot.com",
  "apiKey": "AIzaSyDY9SIzAE-pwYR3KLQiqBOXhZEhCJ9ouDk",
  "authDomain": "ivoirconnect-gan53.firebaseapp.com",
  "messagingSenderId": "794925007591"
};


// Initialize Firebase
let app: FirebaseApp;
if (!getApps().length) {
    app = initializeApp(firebaseConfig);
} else {
    app = getApp();
}

const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

export { app, auth, db, storage, firebaseConfig };
