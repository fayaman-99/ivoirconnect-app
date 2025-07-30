import { FieldValue, Timestamp } from "firebase/firestore";
import type { Product as BaseProduct, Category as BaseCategory, OrderStatus, Establishment as BaseEstablishment } from "@/types";

export type Product = BaseProduct;
export type Category = BaseCategory;
export type Establishment = BaseEstablishment;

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
    status: OrderStatus;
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

    