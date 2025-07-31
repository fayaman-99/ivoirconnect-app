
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
    
    // Ajout des métadonnées pour le type de contenu
    const metadata = {
        contentType: file.type,
    };

    const snapshot = await uploadBytes(storageRef, file, metadata);
    const url = await getDownloadURL(snapshot.ref);
    return { url, path };
};

/**
 * Téléverse une image de produit sur Firebase Storage.
 * @param userId - L'ID de l'utilisateur.
 * @param file - Le fichier (File) à téléverser.
 * @returns Une promesse qui se résout avec un objet contenant l'URL et le chemin du fichier.
 */
export const uploadProductImage = async (userId: string, file: File): Promise<{ url: string, path: string }> => {
    if (!file) {
        throw new Error("Aucun fichier fourni pour le téléversement.");
    }

    const path = `products/${userId}/${Date.now()}_${file.name}`;
    const storageRef = ref(storage, path);
    
    try {
        const metadata = {
            contentType: file.type,
        };

        const snapshot = await uploadBytes(storageRef, file, metadata);
        const url = await getDownloadURL(snapshot.ref);
        
        return { url, path };
    } catch (error) {
        console.error(`Erreur lors du téléversement du fichier ${file.name}:`, error);
        throw new Error(`Le téléversement de l'image "${file.name}" a échoué. Veuillez réessayer.`);
    }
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
