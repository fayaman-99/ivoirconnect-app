
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "./firebase";

/**
 * Uploads a file to a specified path in Firebase Storage.
 * This is a generic and robust function for file uploads.
 * @param file The file to upload.
 * @param path The full path in Firebase Storage where the file should be saved (e.g., 'produits/USER_ID/filename.jpg').
 * @returns A promise that resolves with the download URL and the full path of the uploaded file.
 */
export async function uploadFile(file: File, path: string): Promise<{ url: string; path: string }> {
  console.log(`[UPLOAD] Attempting to upload file to: ${path}`);
  if (!file) {
    throw new Error("Aucun fichier fourni pour le téléversement.");
  }

  const storageRef = ref(storage, path);

  try {
    const snapshot = await uploadBytes(storageRef, file);
    console.log("[UPLOAD] uploadBytes successful. Snapshot:", snapshot);
    const downloadURL = await getDownloadURL(snapshot.ref);
    console.log(`[UPLOAD] getDownloadURL successful. URL: ${downloadURL}`);
    return { url: downloadURL, path: path };
  } catch (error: any) {
    console.error(`[UPLOAD] Erreur lors du téléversement du fichier vers: ${path}`, error);
    // Log the full error object to see more details in the console
    console.error("[UPLOAD] Full error object:", error);
    throw new Error(`Le téléversement du fichier a échoué. Code: ${error.code}. Message: ${error.message}`);
  }
}

    