

import { FieldValue, Timestamp } from "firebase/firestore";

export type Product = {
    id: string;
    name: string;
    description: string;
    price: number;
    category: string;
    position: number;
    imageUrl?: string;
    isAvailable: boolean;
};

export type Category = {
    name: string;
    position: number;
};


export type Establishment = {
    id: string;
    name: string;
    description: string;
    slug: string;
    openingHours: string;
    whatsappNumber?: string;
    logoUrl?: string;
}

export type CartItem = {
    product: Product;
    quantity: number;
}

export type Order = {
    id?: string;
    establishmentId: string;
    customer: string;
    phone?: string;
    address?: string;
    items: {
        productId: string;
        name: string;
        quantity: number;
        price: number;
    }[];
    total: number;
    status: "En attente" | "Livré" | "Annulé";
    paymentMethod: string;
    createdAt: FieldValue;
}

export type ChatSession = {
    id: string;
    establishmentId: string;
    customerId: string;
    lastMessage?: string;
    createdAt: Timestamp;
    isReadByEstablishment: boolean;
    isArchived: boolean;
};

export type ChatMessage = {
    id: string;
    text: string;
    senderId: string; // customerId or establishment owner's UID
    timestamp: Timestamp;
};

    
