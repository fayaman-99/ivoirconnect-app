
// Ce fichier sert à définir les types de données partagés par toute l'application.
import { z } from 'zod';

export interface EstablishmentSettings {
  name: string;
  description: string;
  hours: string;
  location?: string;
  whatsappNumber?: string;
  logoUrl?: string;
  logoPath?: string;
  slug?: string;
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
  imageUrl?: string;
  imagePath?: string;
  isOutOfStock?: boolean; // Rupture de stock
  createdAt: any; // Firestore Timestamp
  updatedAt?: any;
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
  customerName?: string;
  deliveryInfo: string; // Adresse ou N° de Table
  customerPhone?: string;
  paymentMethod: 'Espèce' | 'Mobile Money';
  items: OrderItem[];
  total: number;
  status: 'pending' | 'completed' | 'cancelled';
  userId: string;
}

// Schéma d'entrée pour la génération de description de produit
export const GenerateDescriptionInputSchema = z.object({
  productName: z.string().describe("Le nom du produit."),
  categoryName: z.string().describe("La catégorie à laquelle le produit appartient."),
});
export type GenerateDescriptionInput = z.infer<typeof GenerateDescriptionInputSchema>;
