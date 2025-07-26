
"use client";

import { useState, useEffect, FormEvent, useMemo } from "react";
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
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import { collection, doc, addDoc, getDocs, updateDoc, deleteDoc } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { uploadFile } from "@/app/actions";

type Product = {
    id: string;
    name: string;
    price: string;
    category: string;
    description: string;
    image: string;
    hint: string;
};

// Form state type
type ProductFormState = {
  name: string;
  description: string;
  price: string;
  category: string;
  imageFile: File | null;
  imagePreviewUrl: string | null;
};

const initialFormState: ProductFormState = {
  name: '',
  description: '',
  price: '',
  category: '',
  imageFile: null,
  imagePreviewUrl: null,
};

export default function DashboardProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [localCategories, setLocalCategories] = useState<string[]>([]);
  const [newCategory, setNewCategory] = useState("");
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [isProductDialogOpen, setIsProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState<ProductFormState>(initialFormState);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const categories = useMemo(() => {
    const allCategories = products.map(p => p.category);
    const combined = [...new Set([...allCategories, ...localCategories])];
    return combined.filter(c => c).sort();
  }, [products, localCategories]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        await fetchProducts(user.uid);
      } else {
        setCurrentUser(null);
        setProducts([]);
      }
    });
    return () => unsubscribe();
  }, []);

   useEffect(() => {
    if (isProductDialogOpen) {
        if (editingProduct) {
          setProductForm({
            name: editingProduct.name,
            description: editingProduct.description,
            price: editingProduct.price,
            category: editingProduct.category,
            imageFile: null,
            imagePreviewUrl: editingProduct.image
          });
        } else {
          setProductForm({
            ...initialFormState,
            category: categories.length > 0 ? categories[0] : ''
          });
        }
    }
  }, [editingProduct, isProductDialogOpen, categories]);
  
  const handleFormInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setProductForm(prev => ({ ...prev, [name]: value }));
  };

  const handleFormSelectChange = (value: string) => {
    setProductForm(prev => ({ ...prev, category: value }));
  };
  
  const handleFormFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setProductForm(prev => ({ 
        ...prev, 
        imageFile: file,
        imagePreviewUrl: URL.createObjectURL(file)
      }));
    }
  };

  const fetchProducts = async (userId: string) => {
    try {
      const productsCollection = collection(db, "establishments", userId, "products");
      const productsSnapshot = await getDocs(productsCollection);
      const productsList = productsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(productsList);
    } catch(e) {
        console.error("Error fetching products", e);
        toast({
            variant: "destructive",
            title: "Erreur",
            description: "Impossible de charger les produits."
        })
    }
  };
  
  const handleAddCategory = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (newCategory && !categories.includes(newCategory)) {
        setLocalCategories(prev => [...prev, newCategory]);
        toast({ title: "Catégorie ajoutée", description: `La catégorie "${newCategory}" est maintenant disponible dans la liste.` });
        setNewCategory("");
        setIsAddCategoryOpen(false);
        setProductForm(prev => ({ ...initialFormState, category: newCategory }));
        setIsProductDialogOpen(true);
    } else {
        setIsAddCategoryOpen(false);
    }
  };
  
  const handleProductFormSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!currentUser || !productForm.category) {
        toast({
            variant: "destructive",
            title: "Catégorie requise",
            description: "Veuillez sélectionner une catégorie pour le produit."
        });
        return;
    }
    setIsSubmitting(true);

    let imageUrl = editingProduct?.image || productForm.imagePreviewUrl || "";
    let imageHint = editingProduct?.hint || "food";

    if (productForm.imageFile) {
        try {
          const fileData = new FormData();
          fileData.append('file', productForm.imageFile);
          fileData.append('path', `establishments/${currentUser.uid}/products/${Date.now()}_${productForm.imageFile.name}`);
          const result = await uploadFile(fileData);
          if (result.success && result.url) {
            imageUrl = result.url;
            setProductForm(prev => ({...prev, imagePreviewUrl: result.url}));
          } else {
            throw new Error(result.error || "Upload failed");
          }
        } catch (error: any) {
            console.error("Error uploading product image:", error);
            toast({
                variant: "destructive",
                title: "Erreur de chargement d'image",
                description: error.message || "Impossible de téléverser l'image."
            });
            setIsSubmitting(false);
            return;
        }
    }
    
    const newProductData = {
      name: productForm.name,
      description: productForm.description,
      price: productForm.price,
      category: productForm.category,
      image: imageUrl || "https://placehold.co/120x120.png",
      hint: imageHint,
    };

    try {
        if (editingProduct && editingProduct.id) {
            const productRef = doc(db, "establishments", currentUser.uid, "products", editingProduct.id);
            await updateDoc(productRef, newProductData);
            toast({ title: "Produit modifié", description: "Le produit a été mis à jour avec succès." });
        } else {
            await addDoc(collection(db, "establishments", currentUser.uid, "products"), newProductData);
            toast({ title: "Produit ajouté", description: "Le nouveau produit a été ajouté avec succès." });
        }
        
        await fetchProducts(currentUser.uid);
        resetProductDialog();
    } catch (e) {
        console.error("Error saving product:", e);
        toast({
            variant: "destructive",
            title: "Erreur de sauvegarde",
            description: "Impossible d'enregistrer le produit."
        });
    } finally {
        setIsSubmitting(false);
    }
  };

  const handleEditClick = (product: Product) => {
    setEditingProduct(product);
    setIsProductDialogOpen(true);
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!currentUser) return;
    try {
        const productRef = doc(db, "establishments", currentUser.uid, "products", productId);
        await deleteDoc(productRef);
        toast({ title: "Produit supprimé", description: "Le produit a été supprimé.", variant: "destructive" });
        await fetchProducts(currentUser.uid);
    } catch (e) {
        console.error("Error deleting product:", e);
        toast({
            variant: "destructive",
            title: "Erreur de suppression",
            description: "Impossible de supprimer le produit."
        });
    }
  };
  
  const resetProductDialog = () => {
    setEditingProduct(null);
    setProductForm(initialFormState);
    setIsProductDialogOpen(false);
  }

  const handleOpenProductDialog = (product: Product | null) => {
    setEditingProduct(product);
    setIsProductDialogOpen(true);
  }

  if (!currentUser) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Produits</CardTitle>
        </CardHeader>
        <CardContent>
          <p>Veuillez vous connecter pour gérer vos produits.</p>
        </CardContent>
      </Card>
    );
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
                            <Button type="submit">Créer la catégorie</Button>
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
                            <DialogTitle>{editingProduct?.id ? 'Modifier le produit' : 'Ajouter un nouveau produit'}</DialogTitle>
                            <DialogDescription>
                                Remplissez les informations ci-dessous pour {editingProduct?.id ? 'modifier' : 'ajouter'} un produit à votre menu.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid gap-2">
                                <Label htmlFor="name">Nom</Label>
                                <Input id="name" name="name" placeholder="Nom du produit" value={productForm.name} onChange={handleFormInputChange} required />
                            </div>
                             <div className="grid gap-2">
                                <Label htmlFor="description">Description</Label>
                                <Textarea id="description" name="description" placeholder="Description du produit (facultatif)" value={productForm.description} onChange={handleFormInputChange}/>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="price">Prix (FCFA)</Label>
                                    <Input id="price" name="price" type="number" placeholder="5000" value={productForm.price} onChange={handleFormInputChange} required />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="category">Catégorie</Label>
                                    <Select name="category" value={productForm.category} onValueChange={handleFormSelectChange}>
                                      <SelectTrigger id="category">
                                        <SelectValue placeholder="Sélectionner une catégorie" />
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
                                <Input id="picture" name="picture" type="file" accept="image/*" onChange={handleFormFileChange} />
                            </div>
                             {productForm.imagePreviewUrl && (
                                <div className="grid gap-2">
                                    <Label>Aperçu de l'image</Label>
                                    <Image 
                                      src={productForm.imagePreviewUrl} 
                                      alt="Aperçu de l'image" 
                                      width={64} height={64} 
                                      className="rounded-md object-cover" 
                                    />
                                </div>
                            )}
                        </div>
                        <DialogFooter>
                           <DialogClose asChild>
                                <Button variant="outline" type="button" onClick={resetProductDialog}>Annuler</Button>
                            </DialogClose>
                            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Enregistrement...' : 'Enregistrer'}</Button>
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
                    alt={product.name}
                    className="aspect-square rounded-md object-cover"
                    height="64"
                    src={product.image || "https://placehold.co/64x64.png"}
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
                      <DropdownMenuItem onClick={() => handleEditClick(product)}><FilePenLine className="mr-2 h-4 w-4" /> Modifier</DropdownMenuItem>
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

    