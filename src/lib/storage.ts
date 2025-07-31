
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { storage } from "./firebase";

/**
 * Uploads a file to a specified path in Firebase Storage.
 * @param file The file to upload.
 * @param path The full path in Firebase Storage where the file should be saved.
 * @returns A promise that resolves with the download URL and the full path.
 */
async function uploadFile(file: File, path: string): Promise<{ url: string; path: string }> {
  if (!file) throw new Error("Aucun fichier fourni pour le téléversement.");
  console.log(`[STORAGE] Début du téléversement vers : ${path}`);
  
  const storageRef = ref(storage, path);
  
  try {
    const snapshot = await uploadBytes(storageRef, file);
    console.log("[STORAGE] Téléversement réussi. Snapshot:", snapshot);
    const downloadURL = await getDownloadURL(snapshot.ref);
    console.log(`[STORAGE] URL de téléchargement obtenue : ${downloadURL}`);
    return { url: downloadURL, path: path };
  } catch (error: any) {
    console.error(`[STORAGE] Erreur critique lors du téléversement vers ${path}:`, error);
    throw new Error(`Le téléversement du fichier a échoué. Code: ${error.code || 'inconnu'}`);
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
    console.log(`[STORAGE] Tentative de suppression de l'image à : ${path}`);
    const imageRef = ref(storage, path);
    try {
        await deleteObject(imageRef);
        console.log(`[STORAGE] Image supprimée avec succès à : ${path}`);
    } catch (error: any) {
        if (error.code === 'storage/object-not-found') {
            console.warn(`[STORAGE] L'image à supprimer n'a pas été trouvée à : ${path}. Pas d'action requise.`);
        } else {
            console.error(`[STORAGE] Erreur lors de la suppression de l'image à ${path}:`, error);
            // Ne pas rejeter l'erreur pour ne pas bloquer le flux principal (ex: mise à jour de produit)
        }
    }
}
