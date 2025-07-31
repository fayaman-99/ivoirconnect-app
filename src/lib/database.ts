import { doc, getDoc, setDoc, DocumentData } from "firebase/firestore";
import { db } from "./firebase";
import { uploadLogoImage, deleteFileByPath } from "./storage";

interface EstablishmentSettings {
    name: string;
    description: string;
    logoUrl?: string;
    logoPath?: string;
}

export const saveEstablishmentSettings = async (
    userId: string, 
    settings: { name: string; description: string; logoFile: File | null }
): Promise<{ newLogoUrl?: string }> => {
    const docRef = doc(db, "establishments", userId);

    try {
        const docSnap = await getDoc(docRef);
        const currentData = docSnap.exists() ? docSnap.data() as DocumentData : {};
        const oldLogoPath = currentData.logoPath;

        let newLogoUrl = currentData.logoUrl;
        let newLogoPath = currentData.logoPath;

        if (settings.logoFile) {
            // Si un ancien logo existe, le supprimer.
            if (oldLogoPath) {
                try {
                    await deleteFileByPath(oldLogoPath);
                } catch (error) {
                    console.error("Impossible de supprimer l'ancien logo (il n'existe peut-être pas ou les permissions sont insuffisantes):", error)
                }
            }
            // Téléverser le nouveau logo
            const { url, path } = await uploadLogoImage(userId, settings.logoFile);
            newLogoUrl = url;
            newLogoPath = path;
        }

        const dataToSave: EstablishmentSettings = {
            name: settings.name,
            description: settings.description,
            logoUrl: newLogoUrl,
            logoPath: newLogoPath,
        };

        await setDoc(docRef, dataToSave, { merge: true });
        
        return { newLogoUrl: settings.logoFile ? newLogoUrl : undefined };

    } catch (error) {
        console.error("Erreur lors de la sauvegarde des paramètres :", error);
        throw error;
    }
};

export const getEstablishmentSettings = async (userId: string): Promise<EstablishmentSettings | null> => {
    const docRef = doc(db, "establishments", userId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
        return docSnap.data() as EstablishmentSettings;
    } else {
        return null;
    }
};
