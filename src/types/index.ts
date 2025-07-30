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
};

export type Category = {
    id: string;
    name: string;
    position: number;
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
