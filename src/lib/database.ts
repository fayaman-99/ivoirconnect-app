import { doc, addDoc, updateDoc, collection, setDoc, getDocs, query, where, writeBatch, runTransaction, deleteDoc, getDoc, collectionGroup } from "firebase/firestore";
import { db } from "./firebase";
import { uploadFile } from "./firebaseUpload";
import type { Category, Product as ProductType } from "@/app/dashboard/products/types";

// Define a more specific type for product data for clarity
export type ProductData = {
    id?: string;
    name: string;
    description: string;
    price: number;
    category: string;
    position: number;
    imageUrl?: string;
};

export type EstablishmentData = {
    name: string;
    description: string;
    slug: string;
    openingHours: string;
    logoUrl: string;
    whatsappNumber?: string;
    categories: Category[];
    cinetpayApiKey?: string;
    cinetpaySiteId?: string;
};


/**
 * Saves a product to Firestore. Handles both creation of new products
 * and updates to existing ones.
 * @param userId The ID of the user (establishment owner).
 * @param productData The product data to save.
 * @param imageFile The new image file to upload (optional).
 * @param productId The ID of the product to update (omit for new products).
 */
export async function saveProduct(userId: string, productData: Omit<ProductData, 'id'>, imageFile: File | null, productId?: string) {
    if (!userId) {
        throw new Error("User ID is required to save a product.");
    }
    
    let imageUrl = productData.imageUrl || '';

    if (imageFile) {
        try {
            const uploadPath = `products/${userId}/`;
            imageUrl = await uploadFile(imageFile, uploadPath);
        } catch (error: any) {
            console.error("Image upload failed:", error);
            throw new Error(error.message || "Le téléversement de l'image a échoué. Veuillez réessayer.");
        }
    }
    
    const dataToSave: Omit<ProductData, 'id'> = {
        ...productData,
        imageUrl: imageUrl,
    };

    try {
        if (productId) {
            const productRef = doc(db, "establishments", userId, "products", productId);
            await updateDoc(productRef, dataToSave);
        } else {
            const productsCollection = collection(db, "establishments", userId, "products");
            await addDoc(productsCollection, dataToSave);
        }
    } catch (error) {
        console.error("Firestore save failed:", error);
        throw new Error("L'enregistrement des informations du produit a échoué.");
    }
}


/**
 * Saves the establishment settings to Firestore.
 * @param userId The ID of the user (establishment owner).
 * @param settingsData The establishment data to save.
 * @param logoFile The new logo file to upload (optional).
 */
export async function saveEstablishmentSettings(userId: string, settingsData: EstablishmentData, logoFile: File | null) {
     if (!userId) {
        throw new Error("User ID is required to save settings.");
    }
    
    const dataToSave = { ...settingsData };
    
    if (logoFile) {
         try {
            const uploadPath = `logos/${userId}/`;
            dataToSave.logoUrl = await uploadFile(logoFile, uploadPath);
        } catch (error: any) {
            console.error("Logo upload failed:", error);
            throw new Error(error.message || "Le téléversement du logo a échoué. Veuillez réessayer.");
        }
    }
      
    // Ensure slug exists, generate from name if not.
    if (!dataToSave.slug && dataToSave.name) {
        const slug = dataToSave.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
        dataToSave.slug = slug;
    }
      
    try {
        const establishmentRef = doc(db, "establishments", userId);
        // Use setDoc with merge:true to create or update the document.
        await setDoc(establishmentRef, dataToSave, { merge: true });
    } catch (error) {
         console.error("Firestore settings save failed:", error);
        throw new Error("L'enregistrement des paramètres a échoué.");
    }
}


/**
 * Deletes a category and all products within it.
 * @param userId The ID of the user (establishment owner).
 * @param categoryName The name of the category to delete.
 */
export async function deleteCategory(userId: string, categoryName: string) {
    if (!userId || !categoryName) {
        throw new Error("User ID and category name are required.");
    }

    try {
        await runTransaction(db, async (transaction) => {
            const establishmentRef = doc(db, "establishments", userId);
            const establishmentDoc = await transaction.get(establishmentRef);

            if (!establishmentDoc.exists()) {
                throw new Error("Establishment not found.");
            }

            const currentCategories: Category[] = establishmentDoc.data().categories || [];
            const newCategories = currentCategories
                .filter(c => c.name !== categoryName)
                .map((c, index) => ({ ...c, position: index }));

            transaction.update(establishmentRef, { categories: newCategories });

            const productsRef = collection(db, "establishments", userId, "products");
            const q = query(productsRef, where("category", "==", categoryName));
            
            const productsToDeleteSnapshot = await getDocs(q);
            productsToDeleteSnapshot.forEach((productDoc) => {
                transaction.delete(productDoc.ref);
            });
        });
    } catch (error) {
        console.error("Error deleting category:", error);
        throw new Error("La suppression de la catégorie a échoué.");
    }
}

/**
 * Deletes a single product from Firestore.
 * @param userId The ID of the user (establishment owner).
 * @param productId The ID of the product to delete.
 */
export async function deleteProduct(userId: string, productId: string) {
    if (!userId || !productId) {
        throw new Error("User ID and Product ID are required.");
    }
    try {
        const productRef = doc(db, "establishments", userId, "products", productId);
        await deleteDoc(productRef);
    } catch (error) {
        console.error("Error deleting product:", error);
        throw new Error("La suppression du produit a échoué.");
    }
}


/**
 * Archives a chat session by setting its `isArchived` flag to true.
 * @param sessionId The ID of the chat session to archive.
 */
export async function archiveChatSession(sessionId: string) {
    if (!sessionId) {
        throw new Error("Session ID is required.");
    }
    try {
        const sessionRef = doc(db, "chats", sessionId);
        await updateDoc(sessionRef, { isArchived: true });
    } catch (error) {
        console.error("Error archiving chat session:", error);
        throw new Error("L'archivage de la conversation a échoué.");
    }
}

/**
 * Deletes a chat session and all its messages.
 * This is a 'hard delete' and is irreversible.
 * @param sessionId The ID of the chat session to delete.
 */
export async function deleteChatSession(sessionId: string) {
    if (!sessionId) {
        throw new Error("Session ID is required for deletion.");
    }

    try {
        const sessionRef = doc(db, "chats", sessionId);
        const messagesRef = collection(sessionRef, "messages");

        // Delete all messages in the subcollection
        const messagesSnapshot = await getDocs(messagesRef);
        const batch = writeBatch(db);
        messagesSnapshot.forEach(doc => {
            batch.delete(doc.ref);
        });
        await batch.commit();

        // Delete the parent chat session document
        await deleteDoc(sessionRef);

    } catch (error) {
        console.error("Error deleting chat session:", error);
        // We re-throw a more user-friendly error, but the original error
        // will still be in the console log.
        throw new Error("La suppression de la conversation a échoué.");
    }
}

/**
 * Deletes all archived chat sessions for a given establishment.
 * @param establishmentId The ID of the establishment.
 */
export async function deleteAllArchivedChats(establishmentId: string) {
    if (!establishmentId) {
        throw new Error("Establishment ID is required.");
    }

    const chatsQuery = query(
        collection(db, 'chats'), 
        where('establishmentId', '==', establishmentId),
        where('isArchived', '==', true)
    );

    const snapshot = await getDocs(chatsQuery);

    if (snapshot.empty) {
        return; // No archived chats to delete
    }

    const batch = writeBatch(db);

    for (const chatDoc of snapshot.docs) {
        // First, delete messages in the subcollection
        const messagesRef = collection(chatDoc.ref, 'messages');
        const messagesSnapshot = await getDocs(messagesRef);
        messagesSnapshot.forEach(messageDoc => {
            batch.delete(messageDoc.ref);
        });

        // Then, delete the chat document itself
        batch.delete(chatDoc.ref);
    }

    await batch.commit();
}