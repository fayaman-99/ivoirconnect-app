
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
  updatedAt?: any; // Firestore Timestamp
}

export interface Category {
  id: string;
  name: string;
  createdAt: any; // Firestore Timestamp
  updatedAt?: any; // Firestore Timestamp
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

// Type partiel pour la création/modification de produit, utilisé dans le formulaire
export type ProductFormData = Omit<Product, 'createdAt' | 'updatedAt' | 'userId' | 'id'> & { 
    id?: string, 
    imageUrl?: string, 
    imagePath?: string 
};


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
