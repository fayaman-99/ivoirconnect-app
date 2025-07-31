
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
 * Téléverse plusieurs images de produit sur Firebase Storage.
 * @param userId - L'ID de l'utilisateur.
 * @param files - Une liste de fichiers (FileList) à téléverser.
 * @returns Une promesse qui se résout avec un tableau d'objets contenant les URLs et les chemins de chaque fichier.
 */
export const uploadProductImages = async (userId: string, files: FileList): Promise<{ url: string, path: string }[]> => {
    if (!files || files.length === 0) {
        return [];
    }

    const uploadPromises: Promise<{ url: string, path: string }>[] = [];

    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        // CORRECTION: Ajout de l'index 'i' pour garantir un nom de fichier unique même lors de téléversements rapides.
        const path = `products/${userId}/${Date.now()}_${i}_${file.name}`;
        const storageRef = ref(storage, path);
        
        const uploadTask = uploadBytes(storageRef, file).then(async (snapshot) => {
            const url = await getDownloadURL(snapshot.ref);
            return { url, path };
        });

        uploadPromises.push(uploadTask);
    }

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
