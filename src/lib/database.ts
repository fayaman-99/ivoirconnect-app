
import { doc, addDoc, updateDoc, collection, getDocs, query, runTransaction, deleteDoc, getDoc, serverTimestamp, orderBy, limit, where, setDoc } from "firebase/firestore";
import { db } from "./firebase";
import { uploadProductImage, uploadLogoImage, deleteImage } from "./storage";
import type { Category, Product, Establishment } from "@/types";

/**
 * Creates a new product, handling image upload first.
 * @param userId ID of the user (establishment).
 * @param productData Data of the product to create.
 * @param imageFile Optional image file to upload.
 */
export async function createProduct(userId: string, productData: Partial<Product>, imageFile: File | null) {
    if (!userId) throw new Error("L'ID utilisateur est requis pour créer un produit.");

    const dataToSave: Partial<Product> = { ...productData };

    if (imageFile) {
        const { url, path } = await uploadProductImage(imageFile, userId);
        dataToSave.imageUrl = url;
        dataToSave.imagePath = path;
    }

    const productsCollection = collection(db, "establishments", userId, "products");
    
    // Get the highest current position to add the new product at the end
    const q = query(productsCollection, orderBy("position", "desc"), limit(1));
    const snapshot = await getDocs(q);
    const lastPosition = snapshot.empty ? -1 : snapshot.docs[0].data().position;
    dataToSave.position = lastPosition + 1;
    
    dataToSave.createdAt = serverTimestamp();
    dataToSave.updatedAt = serverTimestamp();

    await addDoc(productsCollection, dataToSave);
}

/**
 * Updates an existing product, handling image replacement.
 * @param userId ID of the user (establishment).
 * @param productId ID of the product to update.
 * @param productData Data to update for the product.
 * @param imageFile Optional new image file to upload.
 */
export async function updateProduct(userId: string, productId: string, productData: Partial<Product>, imageFile: File | null) {
    if (!userId || !productId) throw new Error("L'ID utilisateur et l'ID produit sont requis.");

    const productRef = doc(db, "establishments", userId, "products", productId);
    const dataToUpdate: Partial<Product> = { ...productData };
    
    if (imageFile) {
        const oldProductSnap = await getDoc(productRef);
        const oldImagePath = oldProductSnap.data()?.imagePath;

        const { url, path } = await uploadProductImage(imageFile, userId);
        dataToUpdate.imageUrl = url;
        dataToUpdate.imagePath = path;

        if (oldImagePath) {
            await deleteImage(oldImagePath);
        }
    }

    dataToUpdate.updatedAt = serverTimestamp();

    delete dataToUpdate.id; 
    delete dataToUpdate.createdAt;

    await updateDoc(productRef, dataToUpdate);
}

/**
 * Saves establishment settings. Handles logo upload internally.
 * @param userId The ID of the user (establishment owner).
 * @param settingsData The establishment data to save.
 * @param logoFile The new logo file to upload (optional).
 */
export async function saveEstablishmentSettings(userId: string, settingsData: Partial<Establishment>, logoFile: File | null) {
    if (!userId) throw new Error("User ID is required to save settings.");
    
    const establishmentRef = doc(db, "establishments", userId);
    const dataToSave: Partial<Establishment> = { ...settingsData };
    
    if (logoFile) {
        const docSnap = await getDoc(establishmentRef);
        const oldData = docSnap.data();
        const oldLogoPath = oldData?.logoPath;

        // Upload new logo
        const { url, path } = await uploadLogoImage(logoFile, userId);
        dataToSave.logoUrl = url;
        dataToSave.logoPath = path; // Save the new path
        
        // Delete the old one if it existed
        if (oldLogoPath) {
            await deleteImage(oldLogoPath);
        }
    }
      
    // Auto-generate slug if it's empty and a name is provided
    if (!dataToSave.slug && dataToSave.name) {
        const slug = dataToSave.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
        dataToSave.slug = slug;
    }
      
    // Use setDoc with merge to create or update the document.
    await setDoc(establishmentRef, dataToSave, { merge: true });
}

/**
 * Creates a new category for an establishment.
 */
export async function addCategory(userId: string, categoryName: string): Promise<void> {
  if (!userId) throw new Error("L'ID de l'utilisateur est requis.");
  if (!categoryName || !categoryName.trim()) throw new Error("Le nom de la catégorie est requis.");
  
  const categoriesRef = collection(db, "establishments", userId, "categories");
  await addDoc(categoriesRef, {
    name: categoryName.trim(),
    createdAt: serverTimestamp(),
  });
}

/**
 * Deletes a category and all products within it.
 */
export async function deleteCategory(userId: string, categoryId: string) {
    if (!userId || !categoryId) throw new Error("User ID and category ID are required.");

    const productsRef = collection(db, "establishments", userId, "products");
    const q = query(productsRef, where("categoryId", "==", categoryId));
    
    // Use a transaction to delete all products and the category atomically
    await runTransaction(db, async (transaction) => {
        const productSnapshot = await getDocs(q);
    
        for (const productDoc of productSnapshot.docs) {
            const productData = productDoc.data() as Product;
            if (productData.imagePath) {
                // Defer image deletion until after transaction, or handle separately
                // For now, we just delete the doc reference.
                // For a more robust solution, collect paths and delete after transaction.
            }
            transaction.delete(productDoc.ref);
        }

        const categoryRef = doc(db, "establishments", userId, "categories", categoryId);
        transaction.delete(categoryRef);
    });

     // Now, delete the images outside the transaction
    const productSnapshot = await getDocs(q);
    for (const productDoc of productSnapshot.docs) {
       const productData = productDoc.data() as Product;
       if (productData.imagePath) {
           await deleteImage(productData.imagePath);
       }
    }
}

/**
 * Updates a category's name.
 */
export async function updateCategoryName(userId: string, categoryId: string, newName:string) {
    if (!userId || !categoryId || !newName.trim()) throw new Error("User ID, Category ID, and a new name are required.");
    const categoryRef = doc(db, "establishments", userId, "categories", categoryId);
    await updateDoc(categoryRef, { name: newName.trim() });
}

/**
 * Deletes a product and its associated image from storage.
 */
export async function deleteProduct(userId: string, product: Product) {
    if (!userId || !product.id) throw new Error("User ID and Product ID are required.");
    
    if (product.imagePath) {
        await deleteImage(product.imagePath);
    }
    
    const productRef = doc(db, "establishments", userId, "products", product.id);
    await deleteDoc(productRef);
}

/**
 * Updates a product's availability status.
 */
export async function updateProductAvailability(userId: string, productId: string, isAvailable: boolean) {
    if (!userId || !productId) throw new Error("User ID and Product ID are required.");
    const productRef = doc(db, "establishments", userId, "products", productId);
    await updateDoc(productRef, { isAvailable });
}

/**
 * Swaps the positions of two products atomically.
 */
export async function swapProductPositions(userId: string, product1Id: string, product2Id: string) {
    if (!userId || !product1Id || !product2Id) throw new Error("User ID and Product IDs are required.");

    const product1Ref = doc(db, "establishments", userId, "products", product1Id);
    const product2Ref = doc(db, "establishments", userId, "products", product2Id);

    return runTransaction(db, async (transaction) => {
        const product1Doc = await transaction.get(product1Ref);
        const product2Doc = await transaction.get(product2Ref);

        if (!product1Doc.exists() || !product2Doc.exists()) {
            throw new Error("L'un des produits à échanger n'a pas été trouvé.");
        }
        
        const pos1 = product1Doc.data().position;
        const pos2 = product2Doc.data().position;
        
        transaction.update(product1Ref, { position: pos2 });
        transaction.update(product2Ref, { position: pos1 });
    });
}

/**
 * Moves a category up or down atomically by swapping createdAt timestamps.
 */
export async function moveCategory(userId: string, categoryIdToMove: string, direction: 'up' | 'down') {
     if (!userId || !categoryIdToMove) throw new Error("User and Category IDs are required.");
    
     const categoriesRef = collection(db, "establishments", userId, "categories");
    
     return runTransaction(db, async (transaction) => {
        const q = query(categoriesRef, orderBy("createdAt", "asc"));
        const snapshot = await getDocs(q); 
        const categories = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Category));
        
        const currentIndex = categories.findIndex(c => c.id === categoryIdToMove);
        if (currentIndex === -1) throw new Error("La catégorie à déplacer n'a pas été trouvée.");

        const otherIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;

        if (otherIndex < 0 || otherIndex >= categories.length) {
            return; // Already at the top or bottom, do nothing.
        }
        
        const categoryToMove = categories[currentIndex];
        const otherCategory = categories[otherIndex];

        // Swap their 'createdAt' timestamps
        const tempTimestamp = categoryToMove.createdAt;
        transaction.update(doc(categoriesRef, categoryToMove.id), { createdAt: otherCategory.createdAt });
        transaction.update(doc(categoriesRef, otherCategory.id), { createdAt: tempTimestamp });
    });
}
