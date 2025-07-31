
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { app } from "./firebase";

const storage = getStorage(app);

/**
 * Téléverse l'image du logo sur Firebase Storage.
 */
export const uploadLogoImage = async (userId: string, file: File): Promise<{ url: string, path: string }> => {
    if (!file) {
        throw new Error("Aucun fichier fourni pour le téléversement.");
    }
    const path = `logos/${userId}/${Date.now()}_${file.name}`;
    const storageRef = ref(storage, path);
    const snapshot = await uploadBytes(storageRef, file);
    const url = await getDownloadURL(snapshot.ref);
    return { url, path };
};

/**
 * Téléverse plusieurs images de produit sur Firebase Storage de manière fiable.
 * @param userId - L'ID de l'utilisateur.
 * @param files - Un tableau de fichiers (File[]) à téléverser.
 * @returns Une promesse qui se résout avec un tableau d'objets contenant les URLs et les chemins de chaque fichier.
 */
export const uploadProductImages = async (userId: string, files: File[]): Promise<{ url: string, path: string }[]> => {
    if (!files || files.length === 0) {
        return [];
    }

    // Créer un tableau de promesses de téléversement.
    // Chaque promesse gère le téléversement d'un seul fichier et la récupération de son URL.
    const uploadPromises = files.map(async (file, i) => {
        const path = `products/${userId}/${Date.now()}_${i}_${file.name}`;
        const storageRef = ref(storage, path);
        
        // 1. Téléverser le fichier.
        const snapshot = await uploadBytes(storageRef, file);
        
        // 2. Obtenir l'URL de téléchargement.
        const url = await getDownloadURL(snapshot.ref);
        
        // 3. Retourner l'objet final pour ce fichier.
        return { url, path };
    });

    // Attendre que toutes les promesses de téléversement dans le tableau soient résolues.
    // Si une seule échoue, Promise.all rejettera la promesse globale, ce qui est le comportement attendu.
    return Promise.all(uploadPromises);
};


/**
 * Supprime un fichier de Firebase Storage en utilisant son chemin complet.
 */
export const deleteFileByPath = async (path: string) => {
    if (!path) return; 
    
    try {
        const storageRef = ref(storage, path);
        await deleteObject(storageRef);
    } catch (error: any) {
        // Ignore les erreurs "objet non trouvé" car le fichier a peut-être déjà été supprimé
        if (error.code !== 'storage/object-not-found') {
            console.error("Erreur lors de la suppression du fichier:", error);
            throw error;
        }
    }
};
