import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { app } from "./firebase";

const storage = getStorage(app);

/**
 * Téléverse un fichier sur Firebase Storage.
 * @param userId - L'ID de l'utilisateur pour créer un chemin de stockage unique.
 * @param file - Le fichier à téléverser.
 * @returns Une promesse qui se résout avec un objet contenant l'URL publique et le chemin de stockage du fichier.
 */
export const uploadLogoImage = async (userId: string, file: File) => {
    if (!file) {
        throw new Error("Aucun fichier fourni pour le téléversement.");
    }
    // Crée un chemin unique pour éviter les conflits de noms de fichiers et organiser par utilisateur.
    const path = `logos/${userId}/${Date.now()}_${file.name}`;
    const storageRef = ref(storage, path);

    // Téléverse le fichier
    const snapshot = await uploadBytes(storageRef, file);
    
    // Récupère l'URL publique
    const url = await getDownloadURL(snapshot.ref);

    // Retourne l'URL et le chemin pour la sauvegarde en base de données
    return { url, path };
};

/**
 * Supprime un fichier de Firebase Storage en utilisant son chemin complet.
 * @param path - Le chemin complet du fichier à supprimer (ex: "logos/userId/image.jpg").
 */
export const deleteFileByPath = async (path: string) => {
    // Ne rien faire si le chemin est invalide pour éviter les erreurs.
    if (!path) return; 
    
    const storageRef = ref(storage, path);
    await deleteObject(storageRef);
};
