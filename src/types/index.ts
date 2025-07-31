
import { Timestamp } from "firebase/firestore";

export type Product = {
    id: string;
    name: string;
    price: number;
    categoryId: string;
    categoryName: string;
    description: string;
    position: number;
    imageUrl?: string;
    imagePath?: string; // Ajout pour suivre le chemin de l'image dans Storage
    isAvailable: boolean;
    createdAt?: Timestamp;
    updatedAt?: Timestamp;
};

export type Category = {
    id: string;
    name: string;
    createdAt?: Timestamp;
};

export type Establishment = {
    id: string;
    name: string;
    description: string;
    slug: string;
    openingHours: string;
    whatsappNumber?: string;
    logoUrl?: string;
};

export type OrderStatus = "En attente" | "Validée" | "Annulé";

export type OrderItem = {
    productId: string;
    name: string;
    quantity: number;
    price: number;
};

export type Order = { 
  id: string; 
  customer: string; 
  createdAt: Timestamp;
  status: OrderStatus;
  items: OrderItem[];
  total: number;
  phone?: string;
  address?: string;
  paymentMethod?: string;
  establishmentId?: string;
};

export type CartItem = {
    product: Product;
    quantity: number;
};
    
