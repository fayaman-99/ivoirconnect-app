import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { app } from "./firebase";

const storage = getStorage(app);

export const uploadLogoImage = async (userId: string, file: File) => {
    if (!file) throw new Error("Aucun fichier fourni.");
    const path = `logos/${userId}/${file.name}`;
    const storageRef = ref(storage, path);
    const snapshot = await uploadBytes(storageRef, file);
    const url = await getDownloadURL(snapshot.ref);
    return { url, path };
};

export const deleteFileByPath = async (path: string) => {
    const storageRef = ref(storage, path);
    await deleteObject(storageRef);
};
