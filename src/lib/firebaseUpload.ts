
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "./firebase"; // Import the initialized storage instance

/**
 * Uploads a file to Firebase Storage and returns the download URL.
 * @param file The file to upload.
 * @param path The path in Firebase Storage where the file should be saved (e.g., 'logos/').
 * @returns A promise that resolves with the download URL of the uploaded file.
 */
export async function uploadFile(file: File, path: string): Promise<string> {
  if (!file) {
    throw new Error("No file provided for upload.");
  }

  // Create a safe file name to avoid issues with special characters
  const safeFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
  const fullPath = `${path}${Date.now()}_${safeFileName}`;
  
  const storageRef = ref(storage, fullPath);

  try {
    const snapshot = await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(snapshot.ref);
    return downloadURL;
  } catch (error: any) {
    console.error(`Error uploading file to path: ${fullPath}`, error);
    // Propagate the original Firebase Storage error message
    throw new Error(error.message || `Failed to upload file. Firebase Storage error: ${error.code}`);
  }
}
