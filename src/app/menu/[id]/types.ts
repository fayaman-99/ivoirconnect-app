
import { FieldValue } from "firebase/firestore";

export type Product = {
    id: string;
    name: string;
    description: string;
    price: string;
    category: string;
    image: string;
    hint: string;
    position: number;
};

export type Category = string;

export type Establishment = {
    id: string;
    name: string;
    description: string;
    slug: string;
    openingHours: string;
    logo?: string;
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
