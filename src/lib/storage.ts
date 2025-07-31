
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { app } from "./firebase";

const storage = getStorage(app);

/**
 * Téléverse une image de produit sur Firebase Storage.
 * @param userId - L'ID de l'utilisateur/propriétaire.
 * @param file - Le fichier (File) à téléverser.
 * @param folder - Le dossier de destination ('products', 'logos', etc.).
 * @returns Une promesse qui se résout avec un objet contenant l'URL et le chemin du fichier.
 */
export const uploadProductImage = async (userId: string, file: File, folder: 'products' | 'logos'): Promise<{ url: string, path: string }> => {
    if (!file) {
        throw new Error("Aucun fichier fourni pour le téléversement.");
    }
    if (!userId) {
        throw new Error("L'ID utilisateur est requis pour le téléversement.");
    }

    // Crée un nom de fichier unique pour éviter les conflits
    const path = `${folder}/${userId}/${Date.now()}_${file.name}`;
    const storageRef = ref(storage, path);
    
    try {
        // Ajout des métadonnées pour le type de contenu, crucial pour que le navigateur comprenne le fichier
        const metadata = {
            contentType: file.type,
        };

        const snapshot = await uploadBytes(storageRef, file, metadata);
        const url = await getDownloadURL(snapshot.ref);
        
        // Retourne l'URL publique et le chemin de stockage pour référence future (ex: suppression)
        return { url, path };

    } catch (error) {
        console.error(`Erreur lors du téléversement du fichier ${file.name}:`, error);
        // Lance une erreur plus descriptive pour le débogage
        throw new Error(`Le téléversement de l'image "${file.name}" a échoué. Vérifiez vos règles de sécurité Storage et la connexion.`);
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
