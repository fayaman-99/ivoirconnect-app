
"use server";

import { revalidatePath } from "next/cache";
import { Order } from "./interfaces";
import { 
    saveProductInDb, 
    deleteProductFromDb, 
    saveEstablishmentSettingsInDb, 
    saveCategoryInDb,
    deleteCategoryAndProducts
} from './server-database';

// --- ACTION: SAUVEGARDER UN PRODUIT ---
export async function saveProductAction(formData: FormData, userId: string) {
    try {
        return await saveProductInDb(formData, userId);
    } catch (err: any) {
        console.error("Erreur dans saveProductAction:", err);
        return { error: err.message || "Une erreur est survenue lors de la sauvegarde du produit." };
    }
}

// --- ACTION: SUPPRIMER UN PRODUIT ---
export async function deleteProductAction(productId: string, userId: string) {
    try {
        return await deleteProductFromDb(productId, userId);
    } catch (err: any) {
        console.error("Erreur dans deleteProductAction:", err);
        return { error: err.message || "Une erreur est survenue lors de la suppression du produit." };
    }
}

// --- ACTION: SAUVEGARDER LES PARAMÈTRES DE L'ÉTABLISSEMENT ---
export async function saveEstablishmentSettingsAction(formData: FormData, userId:string) {
     try {
        return await saveEstablishmentSettingsInDb(formData, userId);
    } catch (err: any) {
        console.error("Erreur dans saveEstablishmentSettingsAction:", err);
        return { error: err.message || "Une erreur inconnue est survenue." };
    }
}

// --- ACTION: SAUVEGARDER UNE CATÉGORIE ---
export async function saveCategoryAction(name: string, userId: string, categoryId?: string) {
    try {
        return await saveCategoryInDb(name, userId, categoryId);
    } catch (err: any) {
        console.error("Erreur dans saveCategoryAction:", err);
        return { error: err.message || "Une erreur inconnue est survenue." };
    }
}

// --- ACTION: SUPPRIMER UNE CATÉGORIE ---
export async function deleteCategoryAction(categoryId: string, userId: string) {
    try {
        return await deleteCategoryAndProducts(categoryId, userId);
    } catch (err: any) {
        console.error("Erreur interne du serveur lors de la suppression de la catégorie:", err);
        return { error: "Une erreur est survenue lors de la suppression de la catégorie et de ses produits." };
    }
}


// --- ACTION: SAUVEGARDER UNE COMMANDE ---
export async function saveOrderAction(orderData: any, userId: string) {
    // Cette fonction n'a pas été refactorisée car elle semble fonctionner
    // et utilise une logique différente (pas de `server-database.ts` requis).
    const db = (await import('./firebase-admin')).db;
    if (!userId) return { error: "ID de l'établissement manquant." };
    if (!orderData.deliveryInfo) return { error: "L'adresse de livraison ou le numéro de table est obligatoire." };
    if (!orderData.items || orderData.items.length === 0) return { error: "La commande est vide." };

    const total = orderData.items.reduce((sum: number, item: any) => sum + item.price * item.quantity, 0);
    const docRef = db.collection(`establishments/${userId}/orders`).doc();

    const newOrder: Omit<Order, 'id'> = {
        ...orderData,
        userId,
        total,
        status: 'pending',
        createdAt: new Date(),
    };

    try {
        await docRef.set(newOrder);
        return { success: true, orderId: docRef.id };
    } catch (err: any) {
        return { error: err.message || "Une erreur inconnue est survenue lors de la création de la commande." };
    }
}

// --- ACTION: METTRE À JOUR LE STATUT D'UNE COMMANDE ---
export async function updateOrderStatusAction(orderId: string, newStatus: Order['status'], userId: string) {
    const db = (await import('./firebase-admin')).db;
    if (!orderId || !newStatus || !userId) {
        return { error: "Les informations sont incomplètes pour mettre à jour le statut." };
    }

    const orderRef = db.doc(`establishments/${userId}/orders/${orderId}`);
    try {
        await orderRef.update({ status: newStatus });
        revalidatePath('/dashboard');
        return { success: true };
    } catch (err: any) {
        return { error: "Une erreur est survenue lors de la mise à jour du statut." };
    }
}

// --- ACTION: SOUMETTRE LE FORMULAIRE DE CONTACT ---
export async function submitContactFormAction(data: any) {
    const db = (await import('./firebase-admin')).db;
    try {
        const contactRequestRef = db.collection('contactRequests').doc();
        await contactRequestRef.set({
            ...data,
            createdAt: new Date(),
        });
        return { success: true };
    } catch (error) {
        console.error("Erreur lors de l'enregistrement de la demande de contact:", error);
        throw new Error("Impossible d'enregistrer la demande de contact.");
    }
}
