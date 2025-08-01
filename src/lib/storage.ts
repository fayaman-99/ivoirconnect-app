
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { app } from "./firebase";

const storage = getStorage(app);

export const uploadProductImage = async (userId: string, file: File, folder: 'products' | 'logos'): Promise<{ url: string, path: string }> => {
    if (!file) {
        throw new Error("Aucun fichier fourni pour le téléversement.");
    }
    if (!userId) {
        throw new Error("L'ID utilisateur est requis pour le téléversement.");
    }

    const path = `${folder}/${userId}/${Date.now()}_${file.name}`;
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
        throw new Error(`Le téléversement de l'image "${file.name}" a échoué. Vérifiez vos règles de sécurité Storage et la connexion.`);
    }
};

export const deleteFileByPath = async (path: string) => {
    if (!path) return; 
    
    try {
        const storageRef = ref(storage, path);
        await deleteObject(storageRef);
    } catch (error: any) {
        if (error.code !== 'storage/object-not-found') {
            console.error("Erreur lors de la suppression du fichier:", error);
            throw error;
        }
    }
};
