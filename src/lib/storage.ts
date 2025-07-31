import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { app } from "./firebase";

const storage = getStorage(app);

export const uploadLogoImage = async (userId: string, file: File) => {
    if (!file) throw new Error("Aucun fichier fourni.");
    // Crée un chemin unique pour éviter les conflits de noms de fichiers
    const path = `logos/${userId}/${Date.now()}_${file.name}`;
    const storageRef = ref(storage, path);
    const snapshot = await uploadBytes(storageRef, file);
    const url = await getDownloadURL(snapshot.ref);
    return { url, path };
};

export const deleteFileByPath = async (path: string) => {
    if (!path) return; // Ne rien faire si le chemin est invalide
    const storageRef = ref(storage, path);
    await deleteObject(storageRef);
};