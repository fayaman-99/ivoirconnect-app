
import { ref, deleteObject } from "firebase/storage";
import { storage } from "./firebase";
import { uploadFile } from "./firebaseUpload";

/**
 * Creates a safe filename and a structured path for product images.
 */
function createProductImagePath(userId: string, file: File): string {
    const safeFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    return `produits/${userId}/${Date.now()}_${safeFileName}`;
}

/**
 * Creates a safe filename and a structured path for logos.
 */
function createLogoPath(userId: string, file: File): string {
    const safeFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    return `logos/${userId}/${Date.now()}_${safeFileName}`;
}

/**
 * Uploads a product image to a dedicated path in Firebase Storage.
 * @param file The image file to upload.
 * @param userId The ID of the user to structure the path correctly.
 * @returns A promise resolving with the URL and path of the uploaded image.
 */
export async function uploadProductImage(file: File, userId: string): Promise<{ url: string, path: string }> {
    if (!userId) throw new Error("L'ID utilisateur est requis pour le téléversement.");
    const path = createProductImagePath(userId, file);
    return uploadFile(file, path);
}

/**
 * Uploads a logo image to a dedicated path in Firebase Storage.
 * @param file The image file to upload.
 * @param userId The ID of the user to structure the path correctly.
 * @returns A promise resolving with the URL and path of the uploaded image.
 */
export async function uploadLogoImage(file: File, userId: string): Promise<{ url: string, path: string }> {
    if (!userId) throw new Error("L'ID utilisateur est requis pour le téléversement.");
    const path = createLogoPath(userId, file);
    return uploadFile(file, path);
}


/**
 * Deletes an image from Firebase Storage.
 * @param path The full path of the file in Firebase Storage.
 * @returns A promise that resolves when the deletion is complete.
 */
export async function deleteImage(path: string): Promise<void> {
    if (!path) {
        console.warn("Aucun chemin fourni, la suppression de l'image est ignorée.");
        return;
    }
    const imageRef = ref(storage, path);
    try {
        await deleteObject(imageRef);
    } catch (error: any) {
        if (error.code === 'storage/object-not-found') {
            console.log(`L'image à supprimer n'a pas été trouvée à l'adresse : ${path}`);
        } else {
            console.error(`Erreur lors de la suppression de l'image à l'adresse ${path}:`, error);
            throw error;
        }
    }
}

    