
import { doc, addDoc, updateDoc, collection, setDoc, getDocs, query, writeBatch, runTransaction, deleteDoc, getDoc, serverTimestamp, orderBy, limit, where } from "firebase/firestore";
import { db } from "./firebase";
import { uploadProductImage, uploadLogoImage, deleteImage } from "./storage";
import type { Category, Product, Establishment } from "@/types";


/**
 * Saves a product (creates or updates) following a robust flow.
 * Handles image upload first, then writes to Firestore.
 * @param userId ID of the user (establishment).
 * @param productData Data of the product to save.
 * @param imageFile Optional image file to upload.
 */
export async function saveProduct(
    userId: string,
    productData: Partial<Product>,
    imageFile: File | null
) {
    console.log("[DB] saveProduct: Start", { userId, productData, imageFile: !!imageFile });
    
    if (!userId) {
        throw new Error("L'ID utilisateur est requis pour enregistrer un produit.");
    }
    
    // Create a mutable copy of the data to save
    const dataToSave: Partial<Product> = { ...productData };
    const isNewProduct = !productData.id;

    // --- 1. Handle image upload ---
    if (imageFile) {
        console.log("[DB] Image file provided. Starting upload process...");
        // If it's an update and an old image exists, delete it first.
        if (productData.imagePath) {
            console.log(`[DB] Deleting old image at path: ${productData.imagePath}`);
            try {
                await deleteImage(productData.imagePath);
            } catch (err) {
                console.warn("Échec de la suppression de l'ancienne image, mais poursuite du processus.", err);
            }
        }
        
        // Upload the new image and get its URL and path
        const { url, path } = await uploadProductImage(imageFile, userId);
        console.log(`[DB] Image uploaded. URL: ${url}, Path: ${path}`);
        dataToSave.imageUrl = url;
        dataToSave.imagePath = path;
    } else {
        console.log("[DB] No new image file provided.");
    }

    // --- 2. Prepare data for Firestore ---
    dataToSave.price = Number(dataToSave.price) || 0;
    dataToSave.updatedAt = serverTimestamp();

    // Ensure categoryName is up-to-date
    if (dataToSave.categoryId) {
        const categoryRef = doc(db, "establishments", userId, "categories", dataToSave.categoryId);
        const categorySnap = await getDoc(categoryRef);
        if (categorySnap.exists()) {
            dataToSave.categoryName = categorySnap.data().name;
        }
    }
    
    const productsCollection = collection(db, "establishments", userId, "products");
    
    // --- 3. Write to Firestore ---
    if (isNewProduct) {
        // For new products, assign a position
        const q = query(productsCollection, orderBy("position", "desc"), limit(1));
        const snapshot = await getDocs(q);
        const lastPosition = snapshot.empty ? -1 : snapshot.docs[0].data().position;
        dataToSave.position = lastPosition + 1;
        dataToSave.createdAt = serverTimestamp();

        console.log("[DB] Creating new product with data:", dataToSave);
        await addDoc(productsCollection, dataToSave);
    } else {
        // For updates, use the existing ID
        const productRef = doc(productsCollection, productData.id);
        delete dataToSave.id; // Don't save the ID inside the document
        delete dataToSave.createdAt; // Don't overwrite creation date
        
        console.log(`[DB] Updating product ${productData.id} with data:`, dataToSave);
        await setDoc(productRef, dataToSave, { merge: true });
    }
    
    console.log("[DB] saveProduct: Success!");
}


/**
 * Saves the establishment settings to Firestore. This function handles the logo upload internally.
 * @param userId The ID of the user (establishment owner).
 * @param settingsData The establishment data to save.
 * @param logoFile The new logo file to upload (optional).
 */
export async function saveEstablishmentSettings(userId: string, settingsData: Partial<Establishment>, logoFile: File | null) {
     if (!userId) {
        throw new Error("User ID is required to save settings.");
    }
    
    const dataToSave: Partial<Establishment> = { ...settingsData };
    
    if (logoFile) {
        // S'il y a un ancien logo (même si nous ne stockons pas son chemin), le nouveau le remplacera.
        const { url, path } = await uploadLogoImage(logoFile, userId);
        dataToSave.logoUrl = url;
    }
      
    if (!dataToSave.slug && dataToSave.name) {
        const slug = dataToSave.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
        dataToSave.slug = slug;
    }
      
    const establishmentRef = doc(db, "establishments", userId);
    await setDoc(establishmentRef, dataToSave, { merge: true });
}

/**
 * Creates a new category for an establishment using a server timestamp for ordering.
 * @param userId The ID of the user (establishment owner)
 * @param categoryName The name of the new category
 */
export async function addCategory(userId: string, categoryName: string): Promise<void> {
  if (!userId) throw new Error("L'ID de l'utilisateur est requis.");
  if (!categoryName || !categoryName.trim()) {
    throw new Error("Le nom de la catégorie est requis.");
  }
  
  const categoriesRef = collection(db, "establishments", userId, "categories");
  await addDoc(categoriesRef, {
    name: categoryName.trim(),
    createdAt: serverTimestamp(),
  });
}


/**
 * Deletes a category. Note: This will fail if products still exist in it.
 * The UI should prevent this.
 * @param userId The ID of the user (establishment owner).
 * @param categoryId The ID of the category to delete.
 */
export async function deleteCategory(userId: string, categoryId: string) {
    if (!userId || !categoryId) {
        throw new Error("User ID and category ID are required.");
    }

    const productsRef = collection(db, "establishments", userId, "products");
    const q = query(productsRef, where("categoryId", "==", categoryId), limit(1));
    const productSnapshot = await getDocs(q);
    if (!productSnapshot.empty) {
        throw new Error("La catégorie n'est pas vide. Supprimez d'abord les produits.");
    }

    const categoryRef = doc(db, "establishments", userId, "categories", categoryId);
    await deleteDoc(categoryRef);
}

/**
 * Updates a category's name and updates all associated products.
 * @param userId The ID of the user (establishment owner).
 * @param categoryId The ID of the category to update.
 * @param newName The new name for the category.
 */
export async function updateCategoryName(userId: string, categoryId: string, newName:string) {
    if (!userId || !categoryId || !newName.trim()) {
        throw new Error("User ID, Category ID, and a new name are required.");
    }

    const categoryRef = doc(db, "establishments", userId, "categories", categoryId);
    const productsRef = collection(db, "establishments", userId, "products");

    const batch = writeBatch(db);

    batch.update(categoryRef, { name: newName.trim() });

    const productsQuery = query(productsRef, where("categoryId", "==", categoryId));
    const productSnapshots = await getDocs(productsQuery);

    productSnapshots.forEach(productDoc => {
        batch.update(productDoc.ref, { categoryName: newName.trim() });
    });

    await batch.commit();
}


/**
 * Deletes a single product from Firestore and its associated image from storage.
 * @param userId The ID of the user (establishment owner).
 * @param product The product object to delete.
 */
export async function deleteProduct(userId: string, product: Product) {
    if (!userId || !product.id) {
        throw new Error("User ID and Product ID are required.");
    }

    // D'abord, supprimer l'image si elle existe
    if (product.imagePath) {
        await deleteImage(product.imagePath).catch(err => {
             console.warn("Échec de la suppression de l'image, mais suppression du document poursuivie.", err);
        });
    }
    
    // Ensuite, supprimer le document produit
    const productRef = doc(db, "establishments", userId, "products", product.id);
    await deleteDoc(productRef);
}

/**
 * Updates a product's availability status.
 * @param userId The ID of the user (establishment owner).
 * @param productId The ID of the product to update.
 * @param isAvailable The new availability status.
 */
export async function updateProductAvailability(userId: string, productId: string, isAvailable: boolean) {
    if (!userId || !productId) {
        throw new Error("User ID and Product ID are required.");
    }
    const productRef = doc(db, "establishments", userId, "products", productId);
    await updateDoc(productRef, { isAvailable });
}


/**
 * Swaps the positions of two products atomically.
 * @param userId The ID of the establishment owner.
 * @param product1Id The ID of the first product.
 * @param product2Id The ID of the second product.
 */
export async function swapProductPositions(
    userId: string,
    product1Id: string,
    product2Id: string,
) {
    if (!userId || !product1Id || !product2Id) {
        throw new Error("User ID and Product IDs are required for swapping.");
    }

    const productsCollection = collection(db, "establishments", userId, "products");
    const product1Ref = doc(productsCollection, product1Id);
    const product2Ref = doc(productsCollection, product2Id);

    try {
        await runTransaction(db, async (transaction) => {
            const product1Doc = await transaction.get(product1Ref);
            const product2Doc = await transaction.get(product2Ref);

            if (!product1Doc.exists() || !product2Doc.exists()) {
                throw new Error("L'un des produits à échanger n'a pas été trouvé.");
            }
            
            const product1Position = product1Doc.data().position;
            const product2Position = product2Doc.data().position;
            
            transaction.update(product1Ref, { position: product2Position });
            transaction.update(product2Ref, { position: product1Position });
        });
    } catch (error) {
        console.error("Swap product positions transaction failed:", error);
        throw new Error("Impossible d'échanger les positions des produits : " + (error as Error).message);
    }
}


/**
 * Moves a category up or down using a robust transaction.
 * This function is atomic and safe from race conditions.
 * @param userId The ID of the establishment owner.
 * @param categoryIdToMove The ID of the category to move.
 * @param direction 'up' or 'down'.
 */
export async function moveCategory(userId: string, categoryIdToMove: string, direction: 'up' | 'down') {
     if (!userId || !categoryIdToMove) {
        throw new Error("User and Category IDs are required.");
    }
    const categoriesRef = collection(db, "establishments", userId, "categories");
    
    return runTransaction(db, async (transaction) => {
        const q = query(categoriesRef, orderBy("createdAt", "asc"));
        const snapshot = await getDocs(q); 
        const categoryDocs = snapshot.docs;
        
        const categories = categoryDocs.map(d => ({ id: d.id, ...d.data() } as Category));
        
        const currentIndex = categories.findIndex(c => c.id === categoryIdToMove);
        if (currentIndex === -1) {
            throw new Error(`Category ${categoryIdToMove} not found.`);
        }

        let otherIndex = -1;
        if (direction === 'up') {
            if (currentIndex > 0) otherIndex = currentIndex - 1;
        } else {
            if (currentIndex < categories.length - 1) otherIndex = currentIndex + 1;
        }

        if (otherIndex === -1) {
            return; // Already at the top or bottom
        }
        
        const categoryToMove = categories[currentIndex];
        const otherCategory = categories[otherIndex];

        const categoryToMoveRef = doc(categoriesRef, categoryToMove.id);
        const otherCategoryRef = doc(categoriesRef, otherCategory.id);

        const tempTimestamp = categoryToMove.createdAt;
        transaction.update(categoryToMoveRef, { createdAt: otherCategory.createdAt });
        transaction.update(otherCategoryRef, { createdAt: tempTimestamp });
    });
}

    