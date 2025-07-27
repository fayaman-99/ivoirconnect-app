
import { doc, addDoc, updateDoc, collection, setDoc, getDocs, query, where } from "firebase/firestore";
import { db } from "./firebase";
import { uploadFile } from "./firebaseUpload";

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
};


/**
 * Saves a product to Firestore. Handles both creation of new products
 * and updates to existing ones.
 * @param userId The ID of the user (establishment owner).
 * @param productData The product data to save.
 * @param imageFile The new image file to upload (optional).
 * @param productId The ID of the product to update (omit for new products).
 */
export async function saveProduct(userId: string, productData: ProductData, imageFile: File | null, productId?: string) {
    if (!userId) {
        throw new Error("User ID is required to save a product.");
    }

    let imageUrl = productData.imageUrl || '';

    // If a new image file is provided, upload it first.
    if (imageFile) {
        const uploadPath = `products/${userId}/`;
        imageUrl = await uploadFile(imageFile, uploadPath);
    }
    
    const dataToSave = {
        ...productData,
        imageUrl: imageUrl, // Use the new or existing image URL
    };

    if (productId) {
        // Update an existing product
        const productRef = doc(db, "establishments", userId, "products", productId);
        await updateDoc(productRef, dataToSave);
    } else {
        // Add a new product
        const productsCollection = collection(db, "establishments", userId, "products");
        await addDoc(productsCollection, dataToSave);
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
    
    let logoUrlToSave = settingsData.logoUrl;

    if (logoFile) {
        const uploadPath = `logos/${userId}/`;
        logoUrlToSave = await uploadFile(logoFile, uploadPath);
    }
      
    // Ensure slug is generated if not present
    const slug = settingsData.slug || (settingsData.name ? settingsData.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') : '');
      
    const dataToSave = {
        ...settingsData,
        logoUrl: logoUrlToSave,
        slug: slug,
    };

    const establishmentRef = doc(db, "establishments", userId);
    await setDoc(establishmentRef, dataToSave, { merge: true });
}
