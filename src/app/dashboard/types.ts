import type { Timestamp } from "firebase/firestore";
import type { OrderStatus } from "@/types";

export type OrderItem = {
    productId: string;
    name: string;
    quantity: number;
    price: number;
};

export type Order = { 
  id: string; 
  customer: string; 
  createdAt: any;
  status: OrderStatus;
  items: OrderItem[];
  total: number;
  phone?: string;
  address?: string;
  paymentMethod?: string;
};
