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
        const currentData = docSnap.exists() ? docSnap.data() : null;
        
        const oldLogoPath = currentData?.logoPath;

        let newLogoUrl = currentData?.logoUrl;
        let newLogoPath = currentData?.logoPath;

        // Si un nouveau fichier est fourni, on gère la logique d'upload et de suppression de l'ancien.
        if (settings.logoFile) {
            // 1. Télécharger la nouvelle image D'ABORD.
            const { url, path } = await uploadLogoImage(userId, settings.logoFile);
            newLogoUrl = url;
            newLogoPath = path;

            // 2. Si un ancien logo existait ET que le nouveau téléchargement a réussi, on le supprime.
            if (oldLogoPath) {
                try {
                    await deleteFileByPath(oldLogoPath);
                } catch (error) {
                    console.error("Impossible de supprimer l'ancien logo (il n'existait peut-être pas ou l'accès est refusé):", error);
                    // On ne bloque pas le processus si la suppression échoue, le plus important est que le nouveau logo soit enregistré.
                }
            }
        }

        const dataToSave: EstablishmentSettings = {
            name: settings.name,
            description: settings.description,
            hours: settings.hours,
            logoUrl: newLogoUrl,
            logoPath: newLogoPath,
        };
        
        // 3. Mettre à jour Firestore avec les informations finales (nouvelles ou anciennes).
        await setDoc(docRef, dataToSave, { merge: true });
        
        return { newLogoUrl: newLogoUrl };

    } catch (error) {
        console.error("Erreur lors de la sauvegarde des paramètres :", error);
        throw error; // Fait remonter l'erreur pour que l'UI puisse réagir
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
