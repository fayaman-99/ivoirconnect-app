

import {
  getFirestore
} from "firebase/firestore";
import { app } from "./firebase"; // client-side firebase
import {
  getMenuDataBySlug as getMenuDataBySlugAdmin
} from "./firebase-admin";

// Get client-side instances
const db = getFirestore(app);


// --- Interfaces ---
export interface EstablishmentSettings {
  name: string;
  description: string;
  hours: string;
  whatsappNumber ? : string;
  logoUrl ? : string;
  logoPath ? : string;
  slug ? : string;
}

export interface Category {
  id: string;
  name: string;
  createdAt: any; // Firestore Timestamp
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  categoryId: string;
  imageUrl ? : string;
  imagePath ? : string;
  isOutOfStock ? : boolean; // Rupture de stock
  createdAt: any; // Firestore Timestamp
  updatedAt ? : any;
  userId: string;
}

export interface CategoryWithProducts extends Category {
  products: Product[];
}

export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: string;
  createdAt: any; // Firestore Timestamp
  customerName ? : string;
  deliveryInfo: string; // Adresse ou N° de Table
  customerPhone ? : string;
  paymentMethod: 'Espèce' | 'Mobile Money';
  items: OrderItem[];
  total: number;
  status: 'pending' | 'completed' | 'cancelled';
  userId: string;
}

/**
 * Récupère les données d'un établissement (settings, categories, produits) par son slug.
 * CÔTÉ SERVEUR : Utilise la fonction admin pour éviter les erreurs client/serveur.
 */
export const getMenuDataBySlug = async (slug: string) => {
  // Cette fonction est maintenant un wrapper pour la fonction admin
  // Elle est appelée depuis un composant serveur (la page menu)
  return getMenuDataBySlugAdmin(slug);
};
