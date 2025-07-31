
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
 * @param files - Une liste de fichiers (FileList) à téléverser.
 * @returns Une promesse qui se résout avec un tableau d'objets contenant les URLs et les chemins de chaque fichier.
 */
export const uploadProductImages = async (userId: string, files: FileList): Promise<{ url: string, path: string }[]> => {
    if (!files || files.length === 0) {
        return [];
    }

    const uploadPromises: Promise<{ url: string, path: string }>[] = [];

    // Crée une fonction asynchrone interne pour gérer le téléversement d'un seul fichier.
    // C'est plus propre et plus sûr que d'utiliser .then() dans la boucle.
    const uploadFile = async (file: File, index: number): Promise<{ url: string, path: string }> => {
        const path = `products/${userId}/${Date.now()}_${index}_${file.name}`;
        const storageRef = ref(storage, path);
        
        // Attend la fin du téléversement
        const snapshot = await uploadBytes(storageRef, file);
        // Attend la récupération de l'URL
        const url = await getDownloadURL(snapshot.ref);
        
        return { url, path };
    };

    for (let i = 0; i < files.length; i++) {
        // Ajoute la promesse retournée par uploadFile au tableau.
        uploadPromises.push(uploadFile(files[i], i));
    }

    // Attend que toutes les promesses de téléversement dans le tableau soient résolues.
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
