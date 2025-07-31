
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { storage } from "./firebase";

/**
 * Uploads a file to a specified path in Firebase Storage.
 * This is a generic helper function.
 * @param file The file to upload.
 * @param path The full path in Firebase Storage where the file should be saved.
 * @returns A promise that resolves with the download URL and the full path.
 */
async function uploadFile(file: File, path: string): Promise<{ url: string; path: string }> {
  if (!file) throw new Error("Aucun fichier fourni pour le téléversement.");
  
  const storageRef = ref(storage, path);
  
  try {
    console.log(`[STORAGE] Starting upload to: ${path}`);
    const snapshot = await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(snapshot.ref);
    console.log(`[STORAGE] Upload successful. URL: ${downloadURL}`);
    return { url: downloadURL, path: path };
  } catch (error: any) {
    console.error(`[STORAGE] Erreur critique lors du téléversement vers ${path}:`, error);
    // Rethrow a more user-friendly error
    throw new Error(`Le téléversement du fichier a échoué. Vérifiez vos règles de sécurité Firebase Storage. Code: ${error.code || 'inconnu'}`);
  }
}

/**
 * Uploads a product image to a dedicated path in Firebase Storage.
 * @param file The image file to upload.
 * @param userId The ID of the user to structure the path correctly.
 * @returns A promise resolving with the URL and path of the uploaded image.
 */
export async function uploadProductImage(file: File, userId: string): Promise<{ url: string, path: string }> {
    if (!userId) throw new Error("L'ID utilisateur est requis pour le téléversement de l'image produit.");
    // Sanitize file name to prevent issues and ensure uniqueness
    const safeFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const path = `produits/${userId}/${Date.now()}_${safeFileName}`;
    return uploadFile(file, path);
}

/**
 * Uploads a logo image to a dedicated path in Firebase Storage.
 * @param file The image file to upload.
 * @param userId The ID of the user to structure the path correctly.
 * @returns A promise resolving with the URL and path of the uploaded image.
 */
export async function uploadLogoImage(file: File, userId: string): Promise<{ url: string, path: string }> {
    if (!userId) throw new Error("L'ID utilisateur est requis pour le téléversement du logo.");
    // Sanitize file name to prevent issues and ensure uniqueness
    const safeFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const path = `logos/${userId}/${Date.now()}_${safeFileName}`;
    return uploadFile(file, path);
}

/**
 * Deletes a file from Firebase Storage if the path is valid.
 * @param path The full path of the file in Firebase Storage.
 */
export async function deleteImage(path: string): Promise<void> {
    if (!path) {
        console.log("[STORAGE] Aucun chemin fourni, suppression de l'image ignorée.");
        return;
    }
    const imageRef = ref(storage, path);
    try {
        console.log(`[STORAGE] Deleting image at: ${path}`);
        await deleteObject(imageRef);
        console.log(`[STORAGE] Image deleted successfully.`);
    } catch (error: any) {
        if (error.code === 'storage/object-not-found') {
            console.warn(`[STORAGE] L'image à supprimer n'a pas été trouvée à : ${path}. Cela peut être normal si l'objet n'a jamais été téléversé ou a déjà été supprimé.`);
        } else {
            // Log other errors but don't throw, as failing to delete an old image shouldn't block the user flow.
            console.error(`[STORAGE] Erreur lors de la suppression de l'image à ${path}:`, error);
        }
    }
}
