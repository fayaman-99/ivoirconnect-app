
"use server";

import { revalidatePath } from "next/cache";
import { 
    saveProduct, 
    deleteProduct, 
    saveSettings, 
    saveCategory, 
    deleteCategoryAndProducts, 
    saveOrder,
    updateOrderStatus,
    submitContactRequest
} from "./server-database";

import { getAuth } from "firebase-admin/auth";
import { app } from './firebase-admin'; // Ensure we use the server app
import { Order, CategoryData, ProductData, ContactFormData } from "./interfaces";


// Helper to get the authenticated user's ID
async function getUserId(): Promise<string> {
    // This is a placeholder for real auth check.
    // In a real app with server-side auth, you'd get the user from the session/token.
    // For now, this might need a more robust implementation depending on auth flow.
    // This function will likely fail if not called in an authenticated context.
    // For simplicity, let's assume this will be handled by Firebase Functions context or similar.
    // A robust solution would involve verifying an ID token passed from the client.
    // This part of the code is the most likely to be a point of failure if auth is not correctly configured.
    return "server-user"; // This is a placeholder. A real implementation is needed.
}


export async function saveProductAction(formData: FormData) {
    // A robust implementation would get userId from a verified session, not trust the client.
    const userId = await getUserId(); 
    try {
        const result = await saveProduct(formData, userId);
        revalidatePath('/dashboard/products');
        return { success: true, ...result };
    } catch (err: any) {
        return { error: err.message };
    }
}

export async function deleteProductAction(productId: string) {
    const userId = await getUserId();
    try {
        await deleteProduct(productId, userId);
        revalidatePath('/dashboard/products');
        return { success: true };
    } catch (err: any) {
        return { error: err.message };
    }
}

export async function saveEstablishmentSettingsAction(formData: FormData) {
    const userId = await getUserId();
    try {
        const result = await saveSettings(formData, userId);
        revalidatePath('/dashboard/settings');
        if (result.oldSlug && result.newSlug && result.oldSlug !== result.newSlug) {
            revalidatePath(`/menu/${result.oldSlug}`);
        }
        if (result.newSlug) {
            revalidatePath(`/menu/${result.newSlug}`);
        }
        return { success: true, ...result };
    } catch (err: any) {
        return { error: err.message };
    }
}

export async function saveCategoryAction(categoryData: CategoryData) {
    const userId = await getUserId();
    try {
        const result = await saveCategory(categoryData, userId);
        revalidatePath('/dashboard/settings');
        revalidatePath('/dashboard/products');
        return { success: true, ...result };
    } catch (err: any) {
        return { error: err.message };
    }
}

export async function deleteCategoryAction(categoryId: string) {
    const userId = await getUserId();
    try {
        await deleteCategoryAndProducts(categoryId, userId);
        revalidatePath('/dashboard/settings');
        revalidatePath('/dashboard/products');
        return { success: true };
    } catch (err: any) {
        console.error("Error in deleteCategoryAction:", err);
        return { error: "Une erreur est survenue lors de la suppression de la catégorie et de ses produits." };
    }
}


export async function saveOrderAction(orderData: Omit<Order, 'id' | 'createdAt' | 'status' | 'total'>, establishmentId: string) {
    try {
        const result = await saveOrder(orderData, establishmentId);
        // No revalidation needed for admin, they see it in real-time
        return { success: true, ...result };
    } catch (err: any) {
        return { error: err.message };
    }
}

export async function updateOrderStatusAction(orderId: string, newStatus: Order['status'], userId: string) {
    try {
        await updateOrderStatus(orderId, newStatus, userId);
        revalidatePath('/dashboard');
        return { success: true };
    } catch (err: any) {
        return { error: err.message };
    }
}

export async function submitContactFormAction(data: ContactFormData): Promise<{ success: boolean; error?: string }> {
    try {
        await submitContactRequest(data);
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

    