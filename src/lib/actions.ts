
"use server";

import { revalidatePath } from "next/cache";
import { Order, OrderItem, ProductFormData } from "./interfaces";
import { 
    saveProduct, 
    deleteProduct, 
    saveEstablishmentSettings, 
    saveCategory, 
    deleteCategory,
    saveOrder,
    updateOrderStatus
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
    return saveProduct(formData, userId);
}

export async function deleteProductAction(productId: string, userId: string) {
    return deleteProduct(productId, userId);
}

export async function saveEstablishmentSettingsAction(formData: FormData, userId: string) {
    return saveEstablishmentSettings(formData, userId);
}

export async function saveCategoryAction(categoryData: CategoryFormData, userId: string, categoryId?: string) {
    return saveCategory(categoryData, userId, categoryId);
}

export async function deleteCategoryAction(categoryId: string, userId: string) {
    return deleteCategory(categoryId, userId);
}

export async function saveOrderAction(orderData: OrderFormData, userId: string) {
    return saveOrder(orderData, userId);
}

export async function updateOrderStatusAction(orderId: string, newStatus: Order['status'], userId: string) {
    return updateOrderStatus(orderId, newStatus, userId);
}
