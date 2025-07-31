
import type { Product, Category, Establishment } from "@/types";

// Re-exporting for local usage to keep imports clean
export type { Product, Category, Establishment };

export type CartItem = {
    product: Product;
    quantity: number;
}

    