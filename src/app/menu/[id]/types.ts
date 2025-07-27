

import { FieldValue } from "firebase/firestore";

export type Product = {
    id: string;
    name: string;
    description: string;
    price: number;
    category: string;
    position: number;
    imageUrl?: string;
};

export type Category = string;

export type Establishment = {
    id: string;
    name: string;
    description: string;
    slug: string;
    openingHours: string;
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
    type: "Sur place" | "Livraison";
    paymentMethod: string;
    createdAt: FieldValue;
}
