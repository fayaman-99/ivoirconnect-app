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

/**
 * Crée un document initial pour un nouvel établissement.
 * C'est utilisé quand un utilisateur se connecte pour la première fois.
 */
export const createInitialEstablishment = async (userId: string): Promise<EstablishmentSettings> => {
    const docRef = doc(db, "establishments", userId);
    const initialData: EstablishmentSettings = {
        name: "Mon Établissement", // Nom par défaut
        description: "",
        hours: "",
        logoUrl: "",
        logoPath: "",
    };
    await setDoc(docRef, initialData);
    return initialData;
};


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

        if (settings.logoFile) {
            const { url, path } = await uploadLogoImage(userId, settings.logoFile);
            newLogoUrl = url;
            newLogoPath = path;

            if (oldLogoPath && oldLogoPath !== newLogoPath) {
                try {
                    await deleteFileByPath(oldLogoPath);
                } catch (error) {
                    console.error("Impossible de supprimer l'ancien logo :", error);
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
        
        await setDoc(docRef, dataToSave, { merge: true });
        
        return { newLogoUrl: newLogoUrl };

    } catch (error) {
        console.error("Erreur lors de la sauvegarde des paramètres :", error);
        throw error;
    }
};

/**
 * Récupère les paramètres d'un établissement.
 * Si l'établissement n'existe pas dans Firestore, il est créé à la volée.
 */
export const getEstablishmentSettings = async (userId: string): Promise<EstablishmentSettings | null> => {
    const docRef = doc(db, "establishments", userId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
        return docSnap.data() as EstablishmentSettings;
    } else {
        // L'utilisateur est authentifié mais n'a pas de document,
        // c'est probablement sa première connexion après une création manuelle.
        // On crée le document pour lui.
        try {
            console.log(`Création du document initial pour l'utilisateur ${userId}`);
            const initialSettings = await createInitialEstablishment(userId);
            return initialSettings;
        } catch (error) {
            console.error("Erreur lors de la création du document initial pour l'utilisateur:", error);
            return null;
        }
    }
};
