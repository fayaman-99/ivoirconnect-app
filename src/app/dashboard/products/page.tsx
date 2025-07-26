
"use client";

import { useState, useEffect, FormEvent, useMemo } from "react";
import { MoreHorizontal, PlusCircle, Trash2, FilePenLine, Tag, ArrowUp, ArrowDown } from "lucide-react";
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
import { auth, db, storage } from "@/lib/firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import { collection, doc, addDoc, getDocs, updateDoc, deleteDoc, writeBatch, query, orderBy } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { useToast } from "@/hooks/use-toast";

type Product = {
    id: string;
    name: string;
    price: string;
    category: string;
    description: string;
    image: string;
    hint: string;
    position: number;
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

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const previewUrl = URL.createObjectURL(file);
      setProductForm(prev => ({ ...prev, imageFile: file, imagePreviewUrl: previewUrl }));
    }
  };

  const handleFormSelectChange = (value: string) => {
    setProductForm(prev => ({ ...prev, category: value }));
  };

  const fetchProducts = async (userId: string) => {
    try {
      const productsCollection = collection(db, "establishments", userId, "products");
      const q = query(productsCollection, orderBy("position"));
      const productsSnapshot = await getDocs(q);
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
    
    try {
        let imageUrl = editingProduct?.image || "https://placehold.co/120x120.png";
        
        if (productForm.imageFile) {
             const imageRef = ref(storage, `establishments/${currentUser.uid}/products/${Date.now()}-${productForm.imageFile.name}`);
             await uploadBytes(imageRef, productForm.imageFile);
             imageUrl = await getDownloadURL(imageRef);
        }
        
        const imageHint = productForm.name.split(' ').slice(0,2).join(' ') || "food";
        
        if (editingProduct && editingProduct.id) {
            const productRef = doc(db, "establishments", currentUser.uid, "products", editingProduct.id);
            const updatedProductData = {
                ...editingProduct,
                name: productForm.name,
                description: productForm.description,
                price: productForm.price,
                category: productForm.category,
                image: imageUrl,
                hint: imageHint,
            };
            await updateDoc(productRef, updatedProductData);
            toast({ title: "Produit modifié", description: "Le produit a été mis à jour avec succès." });
        } else {
            const productsInCategory = products.filter(p => p.category === productForm.category);
            const newPosition = productsInCategory.length > 0 ? Math.max(...productsInCategory.map(p => p.position)) + 1 : 0;
            
            await addDoc(collection(db, "establishments", currentUser.uid, "products"), {
              name: productForm.name,
              description: productForm.description,
              price: productForm.price,
              category: productForm.category,
              image: imageUrl,
              hint: imageHint,
              position: newPosition,
            });
            toast({ title: "Produit ajouté", description: "Le nouveau produit a été ajouté avec succès." });
        }
        
        await fetchProducts(currentUser.uid);
        resetProductDialog();
    } catch (e: any) {
        console.error("Error saving product:", e);
        toast({
            variant: "destructive",
            title: "Erreur de sauvegarde",
            description: e.message || "Impossible d'enregistrer le produit."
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

  const handleMoveProduct = async (productToMove: Product, direction: 'up' | 'down') => {
    if (!currentUser) return;

    const productsInCategory = products
        .filter(p => p.category === productToMove.category)
        .sort((a, b) => a.position - b.position);

    const currentIndex = productsInCategory.findIndex(p => p.id === productToMove.id);
    if (currentIndex === -1) return;

    let otherProduct: Product | undefined;
    if (direction === 'up' && currentIndex > 0) {
        otherProduct = productsInCategory[currentIndex - 1];
    } else if (direction === 'down' && currentIndex < productsInCategory.length - 1) {
        otherProduct = productsInCategory[currentIndex + 1];
    }
    
    if (otherProduct) {
        try {
            const batch = writeBatch(db);
            const productRef = doc(db, "establishments", currentUser.uid, "products", productToMove.id);
            const otherProductRef = doc(db, "establishments", currentUser.uid, "products", otherProduct.id);

            // Swap positions
            batch.update(productRef, { position: otherProduct.position });
            batch.update(otherProductRef, { position: productToMove.position });

            await batch.commit();
            await fetchProducts(currentUser.uid); // Re-fetch to reflect changes
        } catch (error) {
            console.error("Error moving product:", error);
            toast({
                variant: "destructive",
                title: "Erreur",
                description: "Impossible de déplacer le produit."
            });
        }
    }
  };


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
                                <Input id="picture" name="picture" type="file" onChange={handleImageFileChange} accept="image/*" />
                            </div>
                             {productForm.imagePreviewUrl && (
                                <div className="grid gap-2">
                                    <Label>Aperçu de l'image</Label>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img 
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
        {categories.length > 0 ? (
          <div className="space-y-8">
            {categories.map((category) => {
              const productsInCategory = products
                .filter((product) => product.category === category)
                .sort((a,b) => a.position - b.position);

              return (
              <div key={category}>
                <h3 className="text-lg font-semibold mb-4">{category}</h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="hidden w-[100px] sm:table-cell">
                        <span className="sr-only">Image</span>
                      </TableHead>
                      <TableHead>Nom</TableHead>
                      <TableHead className="text-right">Prix</TableHead>
                       <TableHead>Ordre</TableHead>
                      <TableHead>
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {productsInCategory.map((product, index) => (
                        <TableRow key={product.id}>
                          <TableCell className="hidden sm:table-cell">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              alt={product.name}
                              className="aspect-square rounded-md object-cover"
                              height="64"
                              src={product.image || "https://placehold.co/64x64.png"}
                              width="64"
                              data-ai-hint={product.hint}
                            />
                          </TableCell>
                          <TableCell className="font-medium">{product.name}</TableCell>
                          <TableCell className="text-right">{parseInt(product.price).toLocaleString('fr-FR')} FCFA</TableCell>
                           <TableCell>
                             <div className="flex items-center gap-1">
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleMoveProduct(product, 'up')}
                                    disabled={index === 0}
                                    className="h-7 w-7"
                                >
                                    <ArrowUp className="h-4 w-4" />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleMoveProduct(product, 'down')}
                                    disabled={index === productsInCategory.length - 1}
                                    className="h-7 w-7"
                                >
                                    <ArrowDown className="h-4 w-4" />
                                </Button>
                             </div>
                           </TableCell>
                          <TableCell>
                            <div className="flex justify-end">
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
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
            )})}
          </div>
        ) : (
          <div className="text-center text-muted-foreground py-12">
            <p>Aucun produit à afficher.</p>
            <p className="text-sm">Commencez par ajouter une catégorie, puis un produit.</p>
          </div>
        )}
      </CardContent>
      <CardFooter>
        <div className="text-xs text-muted-foreground">
          Affichage de <strong>{products.length}</strong> produits dans <strong>{categories.length}</strong> catégories.
        </div>
      </CardFooter>
    </Card>
  );
}

    