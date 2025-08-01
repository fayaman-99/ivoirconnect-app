
"use server";

import { revalidatePath } from "next/cache";
import { Order } from "./interfaces";
import { 
    saveProduct as saveProductDb, 
    deleteProduct as deleteProductFromDb, 
    saveEstablishmentSettings as saveEstablishmentSettingsDb, 
    saveCategory as saveCategoryDb, 
    deleteCategory as deleteCategoryFromDb,
    saveOrder as saveOrderDb,
    updateOrderStatus as updateOrderStatusDb,
    getEstablishmentSlug
} from "./firebase-admin";
import { generateDescription } from "@/ai/flows/generate-product-description-flow";


// --- Form Data Types ---
export type CategoryFormData = { name: string };
export type OrderFormData = {
    customerName?: string;
    deliveryInfo: string;
    customerPhone?: string;
    paymentMethod: 'Espèce' | 'Mobile Money';
    items: {
        productId: string;
        name: string;
        quantity: number;
        price: number;
    }[];
};

async function revalidatePublicMenu(userId: string) {
    const slug = await getEstablishmentSlug(userId);
    if (slug) {
        revalidatePath(`/menu/${slug}`);
    }
}

export async function saveProductAction(formData: FormData, userId: string) {
    const result = await saveProductDb(formData, userId);
    if(result.success) {
        revalidatePath('/dashboard/products');
        await revalidatePublicMenu(userId);
    }
    return result;
}

export async function deleteProductAction(productId: string, userId: string) {
    const result = await deleteProductFromDb(productId, userId);
    if(result.success) {
        revalidatePath('/dashboard/products');
        await revalidatePublicMenu(userId);
    }
    return result;
}

export async function saveEstablishmentSettingsAction(formData: FormData, userId: string) {
     const result = await saveEstablishmentSettingsDb(formData, userId);
     if(result.success) {
        revalidatePath('/dashboard/settings');
        if (result.oldSlug && result.newSlug && result.oldSlug !== result.newSlug) {
             revalidatePath(`/menu/${result.oldSlug}`);
        }
        if(result.newSlug) {
          revalidatePath(`/menu/${result.newSlug}`);
        }
     }
     return result;
}

export async function saveCategoryAction(categoryData: CategoryFormData, userId: string, categoryId?: string) {
    const result = await saveCategoryDb(categoryData, userId, categoryId);
     if(result.success) {
        revalidatePath('/dashboard/settings');
        revalidatePath('/dashboard/products');
        await revalidatePublicMenu(userId);
     }
     return result;
}

export async function deleteCategoryAction(categoryId: string, userId: string) {
    const result = await deleteCategoryFromDb(categoryId, userId);
    if(result.success) {
        revalidatePath('/dashboard/settings');
        revalidatePath('/dashboard/products');
        await revalidatePublicMenu(userId);
    }
    return result;
}

export async function saveOrderAction(orderData: OrderFormData, userId: string) {
    const result = await saveOrderDb(orderData, userId);
    // Pas de revalidation nécessaire, le dashboard utilise un listener temps réel.
    return result;
}

export async function updateOrderStatusAction(orderId: string, newStatus: Order['status'], userId: string) {
    const result = await updateOrderStatusDb(orderId, newStatus, userId);
     if(result.success) {
        revalidatePath('/dashboard');
    }
    return result;
}

export async function generateDescriptionAction(productName: string, categoryName: string): Promise<{description?: string, error?: string}> {
    if (!productName || !categoryName) {
        return { error: "Le nom du produit et la catégorie sont requis." };
    }
    try {
        const description = await generateDescription({ productName, categoryName });
        return { description };
    } catch (error: any) {
        console.error("Erreur lors de la génération de la description:", error);
        return { error: "La génération de la description a échoué. Veuillez réessayer." };
    }
}
