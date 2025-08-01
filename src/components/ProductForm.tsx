
"use client";

import { useState } from "react";
import { saveProductAction } from "@/lib/actions";
import { Category, Product } from "@/lib/interfaces";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";

// --- Type partiel pour la création/modification ---
export type ProductFormData = Omit<Product, 'createdAt' | 'updatedAt' | 'userId' | 'id'> & { 
    id?: string, 
    imageUrl?: string, 
    imagePath?: string 
};

interface Props {
  productInitial: ProductFormData;
  categories: Category[];
  userId: string;
  onSave: () => void;
  onCancel: () => void;
}

export function ProductForm({ productInitial, categories, userId, onSave, onCancel }: Props) {
  const [productData, setProductData] = useState(productInitial);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewURL, setPreviewURL] = useState<string | undefined>(productData.imageUrl);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        setError("Fichier non supporté. Veuillez sélectionner une image.");
        setPreviewURL(productData.imageUrl); // Reset preview
        setImageFile(null);
        return;
      }
      setError(null);
      setImageFile(file);
      setPreviewURL(URL.createObjectURL(file));
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setProductData({ ...productData, [name]: value });
  };
  
  const handleCategoryChange = (value: string) => {
    setProductData({ ...productData, categoryId: value });
  };
  
  const handleStockChange = (checked: boolean) => {
    setProductData({ ...productData, isOutOfStock: checked });
  };
  

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) {
        setError("L'utilisateur n'est pas authentifié.");
        return;
    }
    setLoading(true);
    setError(null);

    const formData = new FormData();
    const finalProductData = { ...productData };
    formData.append("productData", JSON.stringify(finalProductData));
    
    if (imageFile) {
        formData.append("imageFile", imageFile);
    }
    
    try {
        const result = await saveProductAction(formData, userId);
        if(result.error) {
            throw new Error(result.error);
        }
        onSave();
    } catch (err: any) {
      console.error("Erreur enregistrement :", err);
      setError("Erreur : " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const isFormInvalid = !productData.name?.trim() || !productData.price || !productData.categoryId;


  return (
     <form onSubmit={handleSubmit}>
        <Card>
            <CardHeader>
                <CardTitle>{productData.id ? "Modifier le Produit" : "Nouveau Produit"}</CardTitle>
                <CardDescription>
                    {productData.id ? "Modifiez les détails de cet article." : "Ajoutez un nouvel article à votre menu."}
                </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
                {error && <p className="text-red-500 text-sm font-medium">{error}</p>}

                <div className="grid gap-2">
                    <Label htmlFor="product-name">Nom du produit</Label>
                    <Input id="product-name" name="name" value={productData.name} onChange={handleChange} placeholder="Ex: Poulet braisé" required disabled={loading} />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="product-category">Catégorie</Label>
                    <Select name="categoryId" value={productData.categoryId || ''} onValueChange={handleCategoryChange} required disabled={loading}>
                        <SelectTrigger id="product-category"><SelectValue placeholder="Sélectionnez une catégorie" /></SelectTrigger>
                        <SelectContent>
                            {categories.map(cat => (
                                <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="product-description">Description (optionnel)</Label>
                    <Textarea id="product-description" name="description" value={productData.description || ''} onChange={handleChange} placeholder="Écrivez une description pour votre produit." disabled={loading} />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="product-price">Prix (FCFA)</Label>
                    <Input id="product-price" name="price" type="number" value={productData.price || ''} onChange={handleChange} placeholder="Ex: 3500" required disabled={loading} />
                </div>
                
                <div className="flex items-center space-x-2">
                    <Checkbox id="isOutOfStock" checked={productData.isOutOfStock} onCheckedChange={handleStockChange} disabled={loading} />
                    <label
                        htmlFor="isOutOfStock"
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                        En rupture de stock
                    </label>
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="product-image">Image (optionnel)</Label>
                    {previewURL && (
                       <Image src={previewURL} alt="Aperçu" width={100} height={100} className="rounded-md object-cover" />
                    )}
                    <Input id="product-image" type="file" accept="image/*" onChange={handleFileChange} disabled={loading} />
                    <p className="text-sm text-muted-foreground">La nouvelle image remplacera l'ancienne.</p>
                </div>
            </CardContent>
            <CardFooter className="flex justify-between">
                 <Button type="submit" disabled={loading || isFormInvalid}>
                    {loading ? "Enregistrement..." : "Enregistrer le produit"}
                </Button>
                 <Button type="button" variant="ghost" onClick={onCancel} disabled={loading}>
                    Annuler
                </Button>
            </CardFooter>
        </Card>
    </form>
  );
}
