import { doc, getDoc, setDoc, DocumentData } from "firebase/firestore";
import { db } from "./firebase";
import { uploadLogoImage, deleteFileByPath } from "./storage";

interface EstablishmentSettings {
    name: string;
    description: string;
    hours: string;
    logoUrl?: string;
    logoPath?: string;
}

export const saveEstablishmentSettings = async (
    userId: string, 
    settings: { name: string; description: string; hours: string; logoFile: File | null }
): Promise<{ newLogoUrl?: string }> => {
    const docRef = doc(db, "establishments", userId);

    try {
        const docSnap = await getDoc(docRef);
        let currentData: EstablishmentSettings | null = null;
        if(docSnap.exists()){
            currentData = docSnap.data() as EstablishmentSettings;
        }
        
        const oldLogoPath = currentData?.logoPath;

        let newLogoUrl = currentData?.logoUrl;
        let newLogoPath = currentData?.logoPath;

        // Si un nouveau fichier est fourni, on le télécharge et on supprime l'ancien
        if (settings.logoFile) {
            // Supprimer l'ancien logo seulement s'il existe
            if (oldLogoPath) {
                try {
                    await deleteFileByPath(oldLogoPath);
                } catch (error) {
                    console.error("Impossible de supprimer l'ancien logo (il n'existait peut-être pas):", error);
                }
            }
            // Télécharger le nouveau logo
            const { url, path } = await uploadLogoImage(userId, settings.logoFile);
            newLogoUrl = url;
            newLogoPath = path;
        }

        const dataToSave: EstablishmentSettings = {
            name: settings.name,
            description: settings.description,
            hours: settings.hours,
            logoUrl: newLogoUrl,
            logoPath: newLogoPath,
        };

        await setDoc(docRef, dataToSave, { merge: true });
        
        return { newLogoUrl: newLogoUrl };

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