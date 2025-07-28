
export type Product = {
    id?: string;
    name: string;
    price: number;
    category: string;
    description: string;
    position: number;
    imageUrl?: string;
    isAvailable: boolean;
};

export type Category = {
    name: string;
    position: number;
};
