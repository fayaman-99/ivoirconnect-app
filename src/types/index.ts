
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
    isAvailable: boolean;
    createdAt?: Timestamp;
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

export type ChatMessage = {
    id: string;
    text: string;
    isUser: boolean; // true for customer, false for bot/agent
    timestamp: Timestamp;
    isBot?: boolean;
    isError?: boolean;
};

export type ChatSession = {
    id: string;
    customerId: string;
    establishmentId: string;
    lastMessage: string;
    lastMessageAt: Timestamp;
    isArchived: boolean;
};
    
