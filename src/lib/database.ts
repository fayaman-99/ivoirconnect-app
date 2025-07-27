
import { doc, addDoc, updateDoc, collection, setDoc, getDocs, query, where, writeBatch, runTransaction, getDoc } from "firebase/firestore";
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
    categories: Category[];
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

    // If a new image file is provided, upload it first.
    if (imageFile) {
        try {
            const uploadPath = `products/${userId}/`;
            imageUrl = await uploadFile(imageFile, uploadPath);
        } catch (error: any) {
            console.error("Image upload failed:", error);
            // Re-throw the specific error from uploadFile
            throw new Error(error.message || "Le téléversement de l'image a échoué. Veuillez réessayer.");
        }
    }
    
    const dataToSave: Omit<ProductData, 'id'> = {
        ...productData,
        imageUrl: imageUrl, // Use the new or existing image URL
    };

    try {
        if (productId) {
            // Update an existing product
            const productRef = doc(db, "establishments", userId, "products", productId);
            await updateDoc(productRef, dataToSave);
        } else {
            // Add a new product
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
      
    // Ensure slug is generated if not present
    const slug = dataToSave.slug || (dataToSave.name ? dataToSave.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') : '');
    dataToSave.slug = slug;
      
    try {
        const establishmentRef = doc(db, "establishments", userId);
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

    await runTransaction(db, async (transaction) => {
        const establishmentRef = doc(db, "establishments", userId);
        const establishmentDoc = await transaction.get(establishmentRef);

        if (!establishmentDoc.exists()) {
            throw new Error("Establishment not found.");
        }

        // 1. Remove the category from the establishment's category array
        const currentCategories: Category[] = establishmentDoc.data().categories || [];
        const newCategories = currentCategories
            .filter(c => c.name !== categoryName)
            .map((c, index) => ({ ...c, position: index })); // Re-index positions

        transaction.update(establishmentRef, { categories: newCategories });

        // 2. Delete all products in that category
        const productsRef = collection(db, "establishments", userId, "products");
        const q = query(productsRef, where("category", "==", categoryName));
        
        // This get() must not be a transaction.get() because we are inside a transaction.
        // We get the documents first, then delete them inside the transaction.
        const productsToDeleteSnapshot = await getDocs(q);
        
        productsToDeleteSnapshot.forEach((productDoc) => {
            transaction.delete(productDoc.ref);
        });
    });
}
