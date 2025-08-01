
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

// AI Imports
import { z } from "zod";
import { generateDescription } from "@/ai/flows/generate-product-description-flow";


// --- AI Schemas and Types ---
const GenerateDescriptionInputSchema = z.object({
  productName: z.string().describe('The name of the product.'),
  categoryName: z.string().describe('The name of the product category.'),
});
export type GenerateDescriptionInput = z.infer<typeof GenerateDescriptionInputSchema>;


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

// AI Action
export async function generateDescriptionAction(input: GenerateDescriptionInput) {
    try {
        const validatedInput = GenerateDescriptionInputSchema.parse(input);
        const description = await generateDescription(validatedInput);
        return { success: true, description };
    } catch (err: any) {
        if (err instanceof z.ZodError) {
             return { error: "Les données fournies sont invalides." };
        }
        return { error: err.message || "Une erreur est survenue lors de la génération de la description." };
    }
}
