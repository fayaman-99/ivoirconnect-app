
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "./firebase"; // Import the initialized storage instance

/**
 * Uploads a file to Firebase Storage and returns the download URL, inspired by the user's clear example.
 * @param file The file to upload.
 * @param path The path in Firebase Storage where the file should be saved (e.g., 'logos/USER_ID/').
 * @returns A promise that resolves with the download URL of the uploaded file.
 */
export async function uploadFile(file: File, path: string): Promise<string> {
  if (!file) {
    throw new Error("Aucun fichier fourni pour le téléversement.");
  }

  // Create a safe file name
  const safeFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
  const fullPath = `${path}${Date.now()}_${safeFileName}`;
  
  const storageRef = ref(storage, fullPath);

  try {
    const snapshot = await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(snapshot.ref);
    return downloadURL;
  } catch (error: any) {
    console.error(`Erreur lors du téléversement du fichier vers: ${fullPath}`, error);
    // You can inspect error.code here for more specific Firebase Storage errors
    // e.g., 'storage/unauthorized', 'storage/canceled', 'storage/unknown'
    throw new Error(error.message || `Le téléversement du fichier a échoué. Erreur Firebase: ${error.code}`);
  }
}
