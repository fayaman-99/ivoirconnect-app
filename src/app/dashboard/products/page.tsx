
"use client";

import { useState, FormEvent } from "react";
import Image from "next/image";
import { MoreHorizontal, PlusCircle, Trash2, FilePenLine, Tag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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


type Product = {
    id: number;
    name: string;
    price: string;
    category: string;
    description: string;
    image: string;
    hint: string;
};

const initialProducts: Product[] = [
    { id: 1, name: "Alloco & Poulet Braisé", price: "5000", description: "Le meilleur poulet", category: "Plats", image: "https://placehold.co/64x64.png", hint: "grilled chicken" },
    { id: 2, name: "Jus de Bissap", price: "1000", description: "Jus de foléré", category: "Boissons", image: "https://placehold.co/64x64.png", hint: "hibiscus juice" },
    { id: 3, name: "Garba", price: "1500", description: "Attiéké et poisson", category: "Plats", image: "https://placehold.co/64x64.png", hint: "cassava semolina" },
    { id: 4, name: "Frites de Patate Douce", price: "2000", description: "Croustillantes", category: "Accompagnements", image: "https://placehold.co/64x64.png", hint: "sweet potato" },
    { id: 5, name: "Mousse au Chocolat", price: "2500", description: "Un délice", category: "Desserts", image: "https://placehold.co/64x64.png", hint: "chocolate mousse" },
];

export default function DashboardProductsPage() {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [categories, setCategories] = useState([...new Set(initialProducts.map(p => p.category))]);
  const [newCategory, setNewCategory] = useState("");
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [isProductDialogOpen, setIsProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const handleAddCategory = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (newCategory && !categories.includes(newCategory)) {
      setCategories(prev => [...prev, newCategory].sort());
    }
    setNewCategory("");
    setIsAddCategoryOpen(false);
  };
  
  const handleProductFormSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newProductData = {
      name: formData.get("name") as string,
      description: formData.get("description") as string,
      price: formData.get("price") as string,
      category: formData.get("category") as string,
    };

    if (editingProduct) {
      setProducts(products.map(p => p.id === editingProduct.id ? { ...editingProduct, ...newProductData } : p));
    } else {
      const newProduct: Product = {
        id: Date.now(),
        ...newProductData,
        image: "https://placehold.co/64x64.png",
        hint: "food"
      };
      setProducts([newProduct, ...products]);
    }
    
    resetProductDialog();
  };

  const handleEditClick = (product: Product) => {
    setEditingProduct(product);
    setIsProductDialogOpen(true);
  };

  const handleDeleteProduct = (productId: number) => {
    setProducts(products.filter(p => p.id !== productId));
  };
  
  const resetProductDialog = () => {
    setEditingProduct(null);
    setIsProductDialogOpen(false);
  }

  const handleOpenProductDialog = (product: Product | null) => {
    setEditingProduct(product);
    setIsProductDialogOpen(true);
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
            <div>
                <CardTitle>Produits</CardTitle>
                <CardDescription>
                Gérez les produits et les catégories de votre établissement.
                </CardDescription>
            </div>
            <div className="flex gap-2">
                <Dialog open={isAddCategoryOpen} onOpenChange={setIsAddCategoryOpen}>
                    <DialogTrigger asChild>
                        <Button size="sm" variant="outline" className="gap-1">
                            <Tag className="h-3.5 w-3.5" />
                            <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                            Ajouter une catégorie
                            </span>
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <form onSubmit={handleAddCategory}>
                        <DialogHeader>
                            <DialogTitle>Ajouter une nouvelle catégorie</DialogTitle>
                            <DialogDescription>
                                Créez une nouvelle catégorie pour organiser vos produits.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid gap-2">
                                <Label htmlFor="category-name">Nom de la catégorie</Label>
                                <Input 
                                  id="category-name" 
                                  placeholder="Ex: Boissons" 
                                  value={newCategory}
                                  onChange={(e) => setNewCategory(e.target.value)}
                                  required
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <DialogClose asChild>
                                <Button variant="outline" type="button">Annuler</Button>
                            </DialogClose>
                            <Button type="submit">Enregistrer</Button>
                        </DialogFooter>
                      </form>
                    </DialogContent>
                </Dialog>
                <Dialog open={isProductDialogOpen} onOpenChange={(isOpen) => {
                  if (!isOpen) {
                    resetProductDialog();
                  } else {
                    setIsProductDialogOpen(true);
                  }
                }}>
                    <DialogTrigger asChild>
                         <Button size="sm" className="gap-1" onClick={() => handleOpenProductDialog(null)}>
                            <PlusCircle className="h-3.5 w-3.5" />
                            <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                            Ajouter un produit
                            </span>
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <form onSubmit={handleProductFormSubmit}>
                        <DialogHeader>
                            <DialogTitle>{editingProduct ? 'Modifier le produit' : 'Ajouter un nouveau produit'}</DialogTitle>
                            <DialogDescription>
                                Remplissez les informations ci-dessous pour {editingProduct ? 'modifier' : 'ajouter'} un produit à votre menu.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid gap-2">
                                <Label htmlFor="name">Nom</Label>
                                <Input id="name" name="name" placeholder="Nom du produit" defaultValue={editingProduct?.name} required />
                            </div>
                             <div className="grid gap-2">
                                <Label htmlFor="description">Description</Label>
                                <Textarea id="description" name="description" placeholder="Description du produit (facultatif)" defaultValue={editingProduct?.description}/>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="price">Prix (FCFA)</Label>
                                    <Input id="price" name="price" type="number" placeholder="5000" defaultValue={editingProduct?.price} required />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="category">Catégorie</Label>
                                    <Select name="category" defaultValue={editingProduct?.category} required>
                                      <SelectTrigger id="category">
                                        <SelectValue placeholder="Sélectionner" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {categories.map(category => (
                                          <SelectItem key={category} value={category}>{category}</SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                </div>
                            </div>
                             <div className="grid gap-2">
                                <Label htmlFor="picture">Image</Label>
                                <Input id="picture" name="picture" type="file" />
                            </div>
                        </div>
                        <DialogFooter>
                           <DialogClose asChild>
                                <Button variant="outline" type="button" onClick={resetProductDialog}>Annuler</Button>
                            </DialogClose>
                            <Button type="submit">Enregistrer</Button>
                        </DialogFooter>
                       </form>
                    </DialogContent>
                </Dialog>
            </div>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="hidden w-[100px] sm:table-cell">
                <span className="sr-only">Image</span>
              </TableHead>
              <TableHead>Nom</TableHead>
              <TableHead>Catégorie</TableHead>
              <TableHead className="text-right">Prix</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((product) => (
              <TableRow key={product.id}>
                <TableCell className="hidden sm:table-cell">
                  <Image
                    alt="Product image"
                    className="aspect-square rounded-md object-cover"
                    height="64"
                    src={product.image}
                    width="64"
                    data-ai-hint={product.hint}
                  />
                </TableCell>
                <TableCell className="font-medium">{product.name}</TableCell>
                <TableCell>
                  <Badge variant="outline">{product.category}</Badge>
                </TableCell>
                <TableCell className="text-right">{parseInt(product.price).toLocaleString('fr-FR')} FCFA</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button aria-haspopup="true" size="icon" variant="ghost">
                        <MoreHorizontal className="h-4 w-4" />
                        <span className="sr-only">Toggle menu</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuItem onClick={() => handleOpenProductDialog(product)}><FilePenLine className="mr-2 h-4 w-4" /> Modifier</DropdownMenuItem>
                       <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive"><Trash2 className="mr-2 h-4 w-4" /> Supprimer</DropdownMenuItem>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                            <AlertDialogTitle>Êtes-vous sûr de vouloir supprimer ce produit ?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Cette action est irréversible. Le produit sera définitivement supprimé.
                            </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                            <AlertDialogCancel>Annuler</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteProduct(product.id)} className="bg-destructive hover:bg-destructive/90">Supprimer</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                        </AlertDialog>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
      <CardFooter>
        <div className="text-xs text-muted-foreground">
          Affichage de <strong>1-{products.length}</strong> sur <strong>{products.length}</strong> produits
        </div>
      </CardFooter>
    </Card>
  );
}
