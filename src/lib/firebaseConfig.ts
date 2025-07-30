// This file is used to securely manage Firebase configuration.
// It is included in .gitignore to prevent it from being committed to the repository.
// In a production environment (like Firebase App Hosting), environment variables
// will be provided securely.

if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY) {
    console.error("Firebase config is not set. Please check your environment variables.");
}

export const firebaseConfig = {
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
};
