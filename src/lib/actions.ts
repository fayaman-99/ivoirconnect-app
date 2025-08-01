
"use server";

import { revalidatePath } from "next/cache";
import { Order, OrderItem } from "./interfaces";
import { 
    saveProduct, 
    deleteProduct as deleteProductFromDb, 
    saveEstablishmentSettings, 
    saveCategory, 
    deleteCategory as deleteCategoryFromDb,
    saveOrder,
    updateOrderStatus,
    getEstablishmentSlug
} from "./server-database";

export type CategoryFormData = { name: string };
export type OrderFormData = {
    customerName?: string;
    deliveryInfo: string;
    customerPhone?: string;
    paymentMethod: 'Espèce' | 'Mobile Money';
    items: OrderItem[];
};

export async function saveProductAction(formData: FormData, userId: string) {
    const result = await saveProduct(formData, userId);
    if(result.success) {
        revalidatePath('/dashboard/products');
        const slug = await getEstablishmentSlug(userId);
        if (slug) {
            revalidatePath(`/menu/${slug}`);
        }
    }
    return result;
}

export async function deleteProductAction(productId: string, userId: string) {
    const result = await deleteProductFromDb(productId, userId);
    if(result.success) {
        revalidatePath('/dashboard/products');
        const slug = await getEstablishmentSlug(userId);
        if (slug) {
            revalidatePath(`/menu/${slug}`);
        }
    }
    return result;
}

export async function saveEstablishmentSettingsAction(formData: FormData, userId: string) {
     const result = await saveEstablishmentSettings(formData, userId);
     if(result.success) {
        revalidatePath('/dashboard/settings');
        if (result.oldSlug) {
            revalidatePath(`/menu/${result.oldSlug}`);
        }
        if(result.newSlug && result.newSlug !== result.oldSlug) {
          revalidatePath(`/menu/${result.newSlug}`);
        }
     }
     return result;
}

export async function saveCategoryAction(categoryData: CategoryFormData, userId: string, categoryId?: string) {
    const result = await saveCategory(categoryData, userId, categoryId);
     if(result.success) {
        revalidatePath('/dashboard/settings');
        revalidatePath('/dashboard/products');
        const slug = await getEstablishmentSlug(userId);
        if (slug) {
            revalidatePath(`/menu/${slug}`);
        }
     }
     return result;
}

export async function deleteCategoryAction(categoryId: string, userId: string) {
    const result = await deleteCategoryFromDb(categoryId, userId);
    if(result.success) {
        revalidatePath('/dashboard/settings');
        revalidatePath('/dashboard/products');
        const slug = await getEstablishmentSlug(userId);
        if (slug) {
            revalidatePath(`/menu/${slug}`);
        }
    }
    return result;
}

export async function saveOrderAction(orderData: OrderFormData, userId: string) {
    const result = await saveOrder(orderData, userId);
    if(result.success) {
        // La revalidation pour les commandes est gérée par le listener en temps réel sur le dashboard,
        // donc un revalidatePath n'est pas strictement nécessaire ici, mais peut être ajouté si besoin.
    }
    return result;
}

export async function updateOrderStatusAction(orderId: string, newStatus: Order['status'], userId: string) {
    const result = await updateOrderStatus(orderId, newStatus, userId);
     if(result.success) {
        revalidatePath('/dashboard');
    }
    return result;
}
