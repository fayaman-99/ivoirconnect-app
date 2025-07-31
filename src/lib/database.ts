
import {
  doc,
  addDoc,
  updateDoc,
  collection,
  getDocs,
  query,
  runTransaction,
  deleteDoc,
  getDoc,
  serverTimestamp,
  orderBy,
  limit,
  where,
  setDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { uploadProductImage, uploadLogoImage, deleteImage } from './storage';
import type { Category, Product, Establishment } from '@/types';

/**
 * Creates a new product, handling image upload first.
 */
export async function createProduct(
  userId: string,
  productData: Partial<Product>,
  imageFile: File | null
): Promise<void> {
  if (!userId) throw new Error("L'ID de l'utilisateur est requis.");

  const dataToSave: Partial<Product> = { ...productData };

  // 1. Handle image upload first
  if (imageFile) {
    const { url, path } = await uploadProductImage(imageFile, userId);
    dataToSave.imageUrl = url;
    dataToSave.imagePath = path;
  }

  // 2. Get the next position
  const productsCollection = collection(db, 'establishments', userId, 'products');
  const q = query(productsCollection, orderBy('position', 'desc'), limit(1));
  const snapshot = await getDocs(q);
  const lastPosition = snapshot.empty ? -1 : snapshot.docs[0].data().position;
  dataToSave.position = lastPosition + 1;

  // 3. Add timestamps
  dataToSave.createdAt = serverTimestamp();
  dataToSave.updatedAt = serverTimestamp();
  
  // 4. Create the document in Firestore
  await addDoc(productsCollection, dataToSave);
}

/**
 * Updates an existing product, handling image replacement correctly.
 */
export async function updateProduct(
  userId: string,
  productId: string,
  productData: Partial<Product>,
  imageFile: File | null
): Promise<void> {
  if (!userId || !productId)
    throw new Error("L'ID utilisateur et l'ID produit sont requis.");

  const productRef = doc(db, 'establishments', userId, 'products', productId);
  const dataToUpdate: Partial<Product> = { ...productData };

  let oldImagePath: string | undefined;

  // 1. Handle image replacement if a new file is provided
  if (imageFile) {
    const { url, path } = await uploadProductImage(imageFile, userId);
    dataToUpdate.imageUrl = url;
    dataToUpdate.imagePath = path;
  }

  // Add timestamp for the update
  dataToUpdate.updatedAt = serverTimestamp();

  // Prevent overwriting critical fields from form
  delete dataToUpdate.id;
  delete dataToUpdate.createdAt;

  // 2. Atomically update the document and get the old image path
  await runTransaction(db, async (transaction) => {
    const productDoc = await transaction.get(productRef);
    if (!productDoc.exists()) {
      throw new Error("Le produit à mettre à jour n'existe pas.");
    }
    oldImagePath = productDoc.data()?.imagePath;
    transaction.update(productRef, dataToUpdate);
  });


  // 3. After successful transaction, delete the old image if a new one was uploaded
  if (imageFile && oldImagePath) {
    await deleteImage(oldImagePath);
  }
}


/**
 * Saves establishment settings, handling logo upload.
 */
export async function saveEstablishmentSettings(
  userId: string,
  settingsData: Partial<Establishment>,
  logoFile: File | null
): Promise<void> {
  if (!userId) throw new Error('User ID is required to save settings.');

  const establishmentRef = doc(db, 'establishments', userId);
  const dataToSave: Partial<Establishment> = { ...settingsData };
  let oldLogoPath: string | undefined;

  // Step 1: Upload new logo if it exists, outside of the transaction.
  if (logoFile) {
    const { url, path } = await uploadLogoImage(logoFile, userId);
    dataToSave.logoUrl = url;
    dataToSave.logoPath = path;
  }
  
  // Generate slug only if it's missing and name is present
  if (!dataToSave.slug && dataToSave.name) {
    const slug = dataToSave.name
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');
    dataToSave.slug = slug;
  }

  // Step 2: Atomically read the old path and update/set the document.
  try {
    await runTransaction(db, async (transaction) => {
      const establishmentDoc = await transaction.get(establishmentRef);
      if (establishmentDoc.exists()) {
        oldLogoPath = establishmentDoc.data()?.logoPath;
        transaction.update(establishmentRef, dataToSave);
      } else {
        transaction.set(establishmentRef, dataToSave);
      }
    });
  } catch (error) {
    console.error("Transaction failed: ", error);
    // If transaction fails, we should delete the newly uploaded image to avoid orphaned files.
    if (dataToSave.logoPath) {
      await deleteImage(dataToSave.logoPath);
    }
    throw error; // Re-throw the error to be caught by the UI.
  }
  
  // Step 3: After a successful transaction, delete the old logo if a new one was uploaded.
  if (logoFile && oldLogoPath) {
    await deleteImage(oldLogoPath);
  }
}


/**
 * Creates a new category for an establishment.
 */
export async function addCategory(
  userId: string,
  categoryName: string
): Promise<void> {
  if (!userId) throw new Error("L'ID de l'utilisateur est requis.");
  if (!categoryName || !categoryName.trim())
    throw new Error('Le nom de la catégorie est requis.');

  const categoriesRef = collection(db, 'establishments', userId, 'categories');
  await addDoc(categoriesRef, {
    name: categoryName.trim(),
    createdAt: serverTimestamp(),
  });
}

/**
 * Deletes a category and all products within it.
 */
export async function deleteCategory(userId: string, categoryId: string) {
  if (!userId || !categoryId) throw new Error('User ID and category ID are required.');

  const productsRef = collection(db, 'establishments', userId, 'products');
  const q = query(productsRef, where('categoryId', '==', categoryId));
  
  const productSnapshot = await getDocs(q);
  
  // Asynchronously delete all associated images from storage
  const deleteImagePromises = productSnapshot.docs.map(doc => {
    const productData = doc.data() as Product;
    if (productData.imagePath) {
      return deleteImage(productData.imagePath);
    }
    return Promise.resolve();
  });
  await Promise.all(deleteImagePromises);
  
  // Atomically delete the category and all its product documents
  await runTransaction(db, async (transaction) => {
    productSnapshot.docs.forEach((productDoc) => {
        transaction.delete(productDoc.ref);
    });

    const categoryRef = doc(db, 'establishments', userId, 'categories', categoryId);
    transaction.delete(categoryRef);
  });
}


/**
 * Updates a category's name.
 */
export async function updateCategoryName(
  userId: string,
  categoryId: string,
  newName: string
) {
  if (!userId || !categoryId || !newName.trim())
    throw new Error('User ID, Category ID, and a new name are required.');
  const categoryRef = doc(db, 'establishments', userId, 'categories', categoryId);
  await updateDoc(categoryRef, { name: newName.trim() });
}

/**
 * Deletes a product and its associated image from storage.
 */
export async function deleteProduct(userId: string, product: Product) {
  if (!userId || !product.id)
    throw new Error('User ID and Product ID are required.');

  // Delete the image from storage first
  if (product.imagePath) {
    await deleteImage(product.imagePath);
  }

  // Then delete the document from Firestore
  const productRef = doc(db, 'establishments', userId, 'products', product.id);
  await deleteDoc(productRef);
}

/**
 * Updates a product's availability status.
 */
export async function updateProductAvailability(
  userId: string,
  productId: string,
  isAvailable: boolean
) {
  if (!userId || !productId)
    throw new Error('User ID and Product ID are required.');
  const productRef = doc(db, 'establishments', userId, 'products', productId);
  await updateDoc(productRef, { isAvailable });
}

/**
 * Swaps the positions of two products atomically.
 */
export async function swapProductPositions(
  userId: string,
  product1Id: string,
  product2Id: string
) {
  if (!userId || !product1Id || !product2Id)
    throw new Error('User ID and Product IDs are required.');

  const product1Ref = doc(db, 'establishments', userId, 'products', product1Id);
  const product2Ref = doc(db, 'establishments', userId, 'products', product2Id);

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
export async function moveCategory(
  userId: string,
  categoryIdToMove: string,
  direction: 'up' | 'down'
) {
  if (!userId || !categoryIdToMove)
    throw new Error('User and Category IDs are required.');

  const categoriesRef = collection(db, 'establishments', userId, 'categories');

  return runTransaction(db, async (transaction) => {
    const q = query(categoriesRef, orderBy('createdAt', 'asc'));
    const snapshot = await getDocs(q);
    const categories = snapshot.docs.map(
      (d) => ({ id: d.id, ...d.data() } as Category)
    );

    const currentIndex = categories.findIndex((c) => c.id === categoryIdToMove);
    if (currentIndex === -1)
      throw new Error("La catégorie à déplacer n'a pas été trouvée.");

    const otherIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;

    if (otherIndex < 0 || otherIndex >= categories.length) {
      return; // Already at the top or bottom, do nothing.
    }

    const categoryToMove = categories[currentIndex];
    const otherCategory = categories[otherIndex];

    // Swap their 'createdAt' timestamps
    const tempTimestamp = categoryToMove.createdAt;
    transaction.update(doc(categoriesRef, categoryToMove.id), {
      createdAt: otherCategory.createdAt,
    });
    transaction.update(doc(categoriesRef, otherCategory.id), {
      createdAt: tempTimestamp,
    });
  });
}
