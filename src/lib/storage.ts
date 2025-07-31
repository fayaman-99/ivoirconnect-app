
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
 * Téléverse plusieurs images de produit sur Firebase Storage de manière fiable et séquentielle.
 * @param userId - L'ID de l'utilisateur.
 * @param files - Un tableau de fichiers (File[]) à téléverser.
 * @returns Une promesse qui se résout avec un tableau d'objets contenant les URLs et les chemins de chaque fichier.
 */
export const uploadProductImages = async (userId: string, files: File[]): Promise<{ url: string, path: string }[]> => {
    if (!files || files.length === 0) {
        return [];
    }

    const uploadResults: { url: string, path: string }[] = [];

    // Utilisation d'une boucle séquentielle for...of avec un index externe pour une robustesse maximale.
    // Chaque fichier est téléversé et son URL est récupérée avant de passer au suivant.
    let index = 0;
    for (const file of files) {
        // Le nom de fichier combine la date et l'index pour garantir une unicité absolue.
        const path = `products/${userId}/${Date.now()}_${index}_${file.name}`;
        const storageRef = ref(storage, path);
        
        try {
            // Inclusion des métadonnées `contentType` pour un téléversement fiable.
            const metadata = {
                contentType: file.type,
            };

            // 1. Attendre que le fichier soit entièrement téléversé avec ses métadonnées.
            const snapshot = await uploadBytes(storageRef, file, metadata);
            
            // 2. Attendre que l'URL de téléchargement soit récupérée.
            const url = await getDownloadURL(snapshot.ref);
            
            // 3. Ajouter le résultat au tableau.
            uploadResults.push({ url, path });
        } catch (error) {
            console.error(`Erreur lors du téléversement du fichier ${file.name}:`, error);
            // Si un seul téléversement échoue, on arrête tout et on lance une erreur claire.
            throw new Error(`Le téléversement de l'image "${file.name}" a échoué. Veuillez réessayer.`);
        }
        index++;
    }

    // Retourner le tableau complet des résultats une fois que tous les fichiers ont été traités.
    return uploadResults;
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
