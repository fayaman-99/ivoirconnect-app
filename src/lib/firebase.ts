
// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
// IMPORTANT: Replace these values with the ones from your Firebase project console.
const firebaseConfig = {
  apiKey: "AIzaSyDY9SIzAE-pwYR3KLQiqBOXhZEhCJ9ouDk",
  authDomain: "ivoirconnect-gan53.firebaseapp.com",
  projectId: "ivoirconnect-gan53",
  storageBucket: "ivoirconnect-gan53.appspot.com",
  messagingSenderId: "794925007591",
  appId: "1:794925007591:web:1844a603d92c777c8f5842"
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
const storageBucket = firebaseConfig.storageBucket;


export { app, auth, db, storage, storageBucket };
