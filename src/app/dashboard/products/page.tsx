
"use client";

import { useState } from "react";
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


const initialProducts = [
    { name: "Alloco & Poulet Braisé", price: "5,000 FCFA", category: "Plats", image: "https://placehold.co/64x64.png", hint: "grilled chicken" },
    { name: "Jus de Bissap", price: "1,000 FCFA", category: "Boissons", image: "https://placehold.co/64x64.png", hint: "hibiscus juice" },
    { name: "Garba", price: "1,500 FCFA", category: "Plats", image: "https://placehold.co/64x64.png", hint: "cassava semolina" },
    { name: "Frites de Patate Douce", price: "2,000 FCFA", category: "Accompagnements", image: "https://placehold.co/64x64.png", hint: "sweet potato" },
    { name: "Mousse au Chocolat", price: "2,500 FCFA", category: "Desserts", image: "https://placehold.co/64x64.png", hint: "chocolate mousse" },
];

export default function DashboardProductsPage() {
  const [products, setProducts] = useState(initialProducts);
  const [categories, setCategories] = useState([...new Set(initialProducts.map(p => p.category))]);
  const [newCategory, setNewCategory] = useState("");

  const handleAddCategory = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (newCategory && !categories.includes(newCategory)) {
      setCategories(prev => [...prev, newCategory]);
    }
    setNewCategory(""); 
  };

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
                <Dialog>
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
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <DialogClose asChild>
                              <Button type="submit">Enregistrer</Button>
                            </DialogClose>
                        </DialogFooter>
                      </form>
                    </DialogContent>
                </Dialog>
                <Dialog>
                    <DialogTrigger asChild>
                        <Button size="sm" className="gap-1">
                            <PlusCircle className="h-3.5 w-3.5" />
                            <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                            Ajouter un produit
                            </span>
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Ajouter un nouveau produit</DialogTitle>
                            <DialogDescription>
                                Remplissez les informations ci-dessous pour ajouter un produit à votre menu.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid gap-2">
                                <Label htmlFor="name">Nom</Label>
                                <Input id="name" placeholder="Nom du produit" />
                            </div>
                             <div className="grid gap-2">
                                <Label htmlFor="description">Description</Label>
                                <Textarea id="description" placeholder="Description du produit" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="price">Prix (FCFA)</Label>
                                    <Input id="price" type="number" placeholder="5000" />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="category">Catégorie</Label>
                                    <Select>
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
                                <Input id="picture" type="file" />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button type="submit">Enregistrer</Button>
                        </DialogFooter>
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
              <TableRow key={product.name}>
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
                <TableCell className="text-right">{product.price}</TableCell>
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
                      <DropdownMenuItem><FilePenLine className="mr-2 h-4 w-4" /> Modifier</DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive"><Trash2 className="mr-2 h-4 w-4" /> Supprimer</DropdownMenuItem>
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
          Affichage de <strong>1-5</strong> sur <strong>{products.length}</strong> produits
        </div>
      </CardFooter>
    </Card>
  );
}

    