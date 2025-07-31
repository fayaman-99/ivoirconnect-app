
"use client";

import { useState, useEffect, FormEvent, ChangeEvent } from "react";
import Image from "next/image";
import { MoreHorizontal, PlusCircle, Trash2, FilePenLine, Tag, ArrowUp, ArrowDown, Sparkles } from "lucide-react";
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
import { Switch } from "@/components/ui/switch";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { useToast } from "@/components/ui/use-toast";
import { saveProduct, deleteCategory as dbDeleteCategory, deleteProduct as dbDeleteProduct, updateProductAvailability, addCategory, moveCategory, swapProductPositions, updateCategoryName as dbUpdateCategoryName } from "@/lib/database";
import { uploadFile } from "@/lib/firebaseUpload";
import { generateDescription } from "@/ai/flows/generate-product-description";
import type { Product, Category } from "@/types";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type ProductFormState = {
  name: string;
  description: string;
  price: string;
  categoryId: string;
  isAvailable: boolean;
  imageUrl?: string;
};

const initialFormState: ProductFormState = {
  name: '',
  description: '',
  price: '',
  categoryId: '',
  isAvailable: true,
  imageUrl: '',
};

export default function DashboardProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [isProductDialogOpen, setIsProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState<ProductFormState>(initialFormState);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [movingItemId, setMovingItemId] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const { toast } = useToast();
  
  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (!user) {
        setIsLoadingData(false);
      }
    });
    return () => unsubscribe();
  }, []);
  
  // Categories listener
  useEffect(() => {
      if (!currentUser) return;
      
      setIsLoadingData(true);
      const categoriesQuery = query(collection(db, "establishments", currentUser.uid, "categories"), orderBy("createdAt", "asc"));
      const unsubscribeCategories = onSnapshot(categoriesQuery, (snapshot) => {
          const categoriesList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
          setCategories(categoriesList);
          setIsLoadingData(false); // Consider loading finished when categories are here
      }, (error) => {
          console.error("Error fetching categories:", error);
          toast({ variant: "destructive", title: "Erreur", description: "Impossible de charger les catégories." });
          setIsLoadingData(false);
      });

      return () => unsubscribeCategories();
  }, [currentUser, toast]);
  
  // Products listener
  useEffect(() => {
      if (!currentUser) return;

      const productsQuery = query(collection(db, "establishments", currentUser.uid, "products"), orderBy("position"));
      const unsubscribeProducts = onSnapshot(productsQuery, (snapshot) => {
          const productsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
          setProducts(productsList);
      }, (error) => {
          console.error("Error fetching products:", error);
          toast({ variant: "destructive", title: "Erreur", description: "Impossible de charger les produits." });
      });
      
      return () => unsubscribeProducts();
  }, [currentUser, toast]);


  const handleFormInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setProductForm(prev => ({ ...prev, [name]: value }));
  };
  
  const handleImageFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleFormSelectChange = (value: string) => {
    setProductForm(prev => ({ ...prev, categoryId: value }));
  };
  
  const handleAvailabilityChange = async (productId: string, isAvailable: boolean) => {
    if (!currentUser) return;
    try {
        await updateProductAvailability(currentUser.uid, productId, isAvailable);
        toast({
            title: "Disponibilité mise à jour",
            description: `Le produit est maintenant ${isAvailable ? 'disponible' : 'en rupture'}.`
        });
    } catch (e) {
        console.error("Error updating availability:", e);
        toast({
            variant: "destructive",
            title: "Erreur",
            description: "Impossible de mettre à jour la disponibilité."
        });
    }
  }
  
  const handleAddCategory = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!currentUser || isSubmitting || !newCategoryName.trim()) return;
    
    setIsSubmitting(true);
    try {
        await addCategory(currentUser.uid, newCategoryName);
        toast({ title: "Catégorie ajoutée", description: `La catégorie "${newCategoryName}" est maintenant disponible.` });
        
        setNewCategoryName("");
        setIsAddCategoryOpen(false);
    } catch (error: any) {
        console.error("Erreur détaillée lors de l'ajout de la catégorie :", error);
        toast({ 
            variant: "destructive", 
            title: "Erreur lors de l'ajout", 
            description: error.message || "Impossible d'ajouter la catégorie. Vérifiez les règles de sécurité Firestore ou la console du navigateur pour plus de détails." 
        });
    } finally {
        setIsSubmitting(false);
    }
  };

  const handleEditCategory = (category: Category) => {
    setEditingCategory(category);
    setNewCategoryName(category.name);
  };

  const handleUpdateCategoryName = async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!currentUser || !editingCategory || isSubmitting || !newCategoryName.trim()) return;

      setIsSubmitting(true);
      try {
          await dbUpdateCategoryName(currentUser.uid, editingCategory.id, newCategoryName);
          toast({ title: "Catégorie mise à jour", description: `La catégorie a été renommée en "${newCategoryName}".` });
          setEditingCategory(null);
          setNewCategoryName("");
      } catch (error: any) {
          console.error("Error updating category name:", error);
          toast({
              variant: "destructive",
              title: "Erreur de mise à jour",
              description: error.message || "Impossible de renommer la catégorie."
          });
      } finally {
          setIsSubmitting(false);
      }
  };
  
  const handleProductFormSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!currentUser) {
        toast({ variant: "destructive", title: "Erreur", description: "Utilisateur non connecté." });
        return;
    }
    if (!productForm.categoryId) {
        toast({ variant: "destructive", title: "Catégorie requise", description: "Veuillez sélectionner une catégorie." });
        return;
    }

    setIsSubmitting(true);
    let finalImageUrl = editingProduct?.imageUrl || productForm.imageUrl || '';

    try {
        // Step 1: Upload image if a new one is selected
        if (imageFile) {
            const uploadPath = `products/${currentUser.uid}/`;
            finalImageUrl = await uploadFile(imageFile, uploadPath);
        }

        // Step 2: Find category name for consistency
        const category = categories.find(c => c.id === productForm.categoryId);
        if (!category) {
            throw new Error("Catégorie sélectionnée non valide. Veuillez rafraîchir la page.");
        }

        // Step 3: Prepare final product data, ensuring all fields are included.
        const productData = {
            name: productForm.name,
            description: productForm.description,
            price: parseFloat(productForm.price) || 0,
            categoryId: productForm.categoryId,
            categoryName: category.name, // Ensure categoryName is always current
            isAvailable: productForm.isAvailable,
            imageUrl: finalImageUrl,
        };

        // Step 4: Save product data to Firestore
        await saveProduct(currentUser.uid, productData, editingProduct?.id);
        
        toast({ 
            title: editingProduct ? "Produit modifié" : "Produit ajouté", 
            description: `Le produit a été ${editingProduct ? 'mis à jour' : 'ajouté'} avec succès.` 
        });
        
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

  
  const handleDeleteProduct = async (productId: string) => {
    if (!currentUser) return;
    try {
        await dbDeleteProduct(currentUser.uid, productId);
        toast({ title: "Produit supprimé", description: "Le produit a été supprimé.", variant: "destructive" });
    } catch (e) {
        console.error("Error deleting product:", e);
        toast({
            variant: "destructive",
            title: "Erreur de suppression",
            description: "Impossible de supprimer le produit."
        });
    }
  };

  const handleDeleteCategory = async (categoryId: string) => {
    if (!currentUser) return;

    // Check if category has products
     const productsInCategory = products.filter(p => p.categoryId === categoryId);
     if (productsInCategory.length > 0) {
        toast({
            variant: "destructive",
            title: "Suppression impossible",
            description: "Veuillez d'abord supprimer tous les produits de cette catégorie."
        });
        return;
     }

    try {
      await dbDeleteCategory(currentUser.uid, categoryId);
      toast({ title: "Catégorie supprimée", description: "La catégorie a été supprimée." });
    } catch (error: any) {
        console.error("Error deleting category:", error);
        toast({ variant: "destructive", title: "Erreur", description: error.message || "Impossible de supprimer la catégorie." });
    }
  };
  
  const resetProductDialog = () => {
    setEditingProduct(null);
    setProductForm(initialFormState);
    setImageFile(null);
    setImagePreview(null);
    setIsProductDialogOpen(false);
  }

  const handleOpenProductDialog = (product: Product | null) => {
    if (product) {
      setEditingProduct(product);
      setProductForm({
        name: product.name,
        description: product.description,
        price: String(product.price),
        categoryId: product.categoryId,
        isAvailable: product.isAvailable,
        imageUrl: product.imageUrl,
      });
      setImagePreview(product.imageUrl || null);
    } else {
      const sortedCats = [...categories].sort((a, b) => (a.createdAt?.toMillis() || 0) - (b.createdAt?.toMillis() || 0));
      setEditingProduct(null);
      setProductForm({
        ...initialFormState,
        categoryId: sortedCats.length > 0 ? sortedCats[0].id : ''
      });
      setImagePreview(null);
    }
    setImageFile(null);
    setIsProductDialogOpen(true);
  };
  
    const handleMoveProduct = async (
        productsInCategory: Product[],
        currentIndex: number,
        direction: 'up' | 'down'
    ) => {
        if (!currentUser || movingItemId) return;

        const productToMove = productsInCategory[currentIndex];
        const otherIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
        
        if (otherIndex < 0 || otherIndex >= productsInCategory.length) return;

        const productToSwapWith = productsInCategory[otherIndex];

        setMovingItemId(productToMove.id);
        try {
            await swapProductPositions(
                currentUser.uid,
                productToMove.id,
                productToSwapWith.id
            );
        } catch (error) {
            console.error('Error moving product:', error);
            toast({
                variant: 'destructive',
                title: 'Erreur',
                description: "Impossible de déplacer l'élément.",
            });
        } finally {
            setMovingItemId(null);
        }
    };


  const handleMoveCategory = async (id: string, direction: 'up' | 'down') => {
    if (!currentUser || movingItemId) return;
    setMovingItemId(id);
    try {
        await moveCategory(currentUser.uid, id, direction);
    } catch (error) {
        console.error(`Error moving category:`, error);
        toast({ variant: "destructive", title: "Erreur", description: `Impossible de déplacer l'élément.` });
    } finally {
        setMovingItemId(null);
    }
  };

  const handleGenerateDescription = async () => {
    if (isGenerating || !productForm.name || !productForm.categoryId) {
        toast({
            variant: "destructive",
            title: "Informations manquantes",
            description: "Veuillez d'abord saisir un nom et une catégorie pour le produit."
        });
        return;
    }
    
    setIsGenerating(true);
    try {
        const category = categories.find(c => c.id === productForm.categoryId);
        if (!category) throw new Error("Catégorie non trouvée.");

        const result = await generateDescription({
            productName: productForm.name,
            categoryName: category.name
        });
        
        setProductForm(prev => ({...prev, description: result.description}));
        toast({
            title: "Description générée !",
            description: "La description a été ajoutée. Vous pouvez la modifier si nécessaire."
        });
    } catch (error: any) {
        console.error("Error generating description:", error);
        toast({
            variant: "destructive",
            title: "Erreur de l'IA",
            description: error.message || "Impossible de générer la description."
        });
    } finally {
        setIsGenerating(false);
    }
  };


  const renderLoadingSkeleton = () => (
      <Card>
          <CardHeader>
              <Skeleton className="h-8 w-1/4" />
              <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent>
              <div className="space-y-4">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
              </div>
          </CardContent>
      </Card>
  );

  if (isLoadingData) {
      return renderLoadingSkeleton();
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
  
  const sortedCategories = [...categories].sort((a,b) => (a.createdAt?.toMillis() || 0) - (b.createdAt?.toMillis() || 0));

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                  <CardTitle>Produits</CardTitle>
                  <CardDescription>
                  Gérez les produits et les catégories de votre établissement.
                  </CardDescription>
              </div>
              <div className="flex gap-2 self-start sm:self-center">
                  <Dialog open={isAddCategoryOpen} onOpenChange={setIsAddCategoryOpen}>
                      <DialogTrigger asChild>
                          <Button size="sm" variant="outline" className="gap-1">
                              <Tag className="h-3.5 w-3.5" />
                              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                              Catégorie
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
                                    value={newCategoryName}
                                    onChange={(e) => setNewCategoryName(e.target.value)}
                                    required
                                  />
                              </div>
                          </div>
                          <DialogFooter>
                              <DialogClose asChild>
                                  <Button variant="outline" type="button" disabled={isSubmitting}>Annuler</Button>
                              </DialogClose>
                              <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Création..." : "Créer la catégorie"}</Button>
                          </DialogFooter>
                        </form>
                      </DialogContent>
                  </Dialog>
                  <Dialog open={isProductDialogOpen} onOpenChange={(isOpen) => { if (!isOpen) resetProductDialog(); else setIsProductDialogOpen(true); }}>
                      <DialogTrigger asChild>
                          <Button size="sm" className="gap-1" onClick={() => handleOpenProductDialog(null)}>
                              <PlusCircle className="h-3.5 w-3.5" />
                              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                              Produit
                              </span>
                          </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-lg">
                        <form onSubmit={handleProductFormSubmit}>
                          <DialogHeader>
                              <DialogTitle>{editingProduct ? 'Modifier le produit' : 'Ajouter un nouveau produit'}</DialogTitle>
                              <DialogDescription>
                                  Remplissez les informations ci-dessous pour {editingProduct ? 'modifier' : 'ajouter'} un produit à votre menu.
                              </DialogDescription>
                          </DialogHeader>
                          <div className="grid gap-4 py-4">
                            <div className="grid gap-2">
                                <Label htmlFor="image">Image du produit</Label>
                                  {imagePreview && (
                                    <div className="mt-2">
                                        <Image
                                            src={imagePreview}
                                            alt="Aperçu du produit"
                                            width={100}
                                            height={100}
                                            className="rounded-md object-cover"
                                        />
                                    </div>
                                  )}
                                <Input id="image" type="file" accept="image/*" onChange={handleImageFileChange} className="mt-2" />
                              </div>
                              <div className="grid gap-2">
                                  <Label htmlFor="name">Nom</Label>
                                  <Input id="name" name="name" placeholder="Nom du produit" value={productForm.name} onChange={handleFormInputChange} required />
                              </div>
                              <div className="grid gap-2">
                                  <div className="flex items-center justify-between">
                                    <Label htmlFor="description">Description</Label>
                                    <Button 
                                        type="button" 
                                        variant="outline" 
                                        size="sm" 
                                        className="gap-1"
                                        onClick={handleGenerateDescription}
                                        disabled={isGenerating || !productForm.name || !productForm.categoryId}
                                      >
                                        <Sparkles className="h-3.5 w-3.5" />
                                        {isGenerating ? "Génération..." : "IA"}
                                    </Button>
                                  </div>
                                  <Textarea id="description" name="description" placeholder="Description du produit (facultatif)" value={productForm.description} onChange={handleFormInputChange}/>
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                  <div className="grid gap-2">
                                      <Label htmlFor="price">Prix (FCFA)</Label>
                                      <Input id="price" name="price" type="number" placeholder="5000" value={productForm.price} onChange={handleFormInputChange} required />
                                  </div>
                                  <div className="grid gap-2">
                                      <Label htmlFor="categoryId">Catégorie</Label>
                                      <Select name="categoryId" value={productForm.categoryId} onValueChange={handleFormSelectChange} required>
                                        <SelectTrigger id="categoryId">
                                          <SelectValue placeholder="Sélectionner une catégorie" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {sortedCategories.map(category => (
                                            <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                  </div>
                              </div>
                              <div className="items-center flex space-x-2">
                                  <Switch id="isAvailable" checked={productForm.isAvailable} onCheckedChange={(checked) => setProductForm(prev => ({...prev, isAvailable: checked}))} />
                                  <Label htmlFor="isAvailable">Produit disponible</Label>
                              </div>
                          </div>
                          <DialogFooter>
                            <Button variant="outline" type="button" onClick={resetProductDialog} disabled={isSubmitting}>Annuler</Button>
                              <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? 'Enregistrement...' : 'Enregistrer'}
                              </Button>
                          </DialogFooter>
                        </form>
                      </DialogContent>
                  </Dialog>
              </div>
          </div>
        </CardHeader>
        <CardContent>
          {sortedCategories.length > 0 ? (
            <div className="space-y-8">
              {sortedCategories.map((category, catIndex) => {
                const productsInCategory = products
                  .filter((product) => product.categoryId === category.id)
                  .sort((a,b) => a.position - b.position);

                return (
                <div key={category.id}>
                  <div className="flex items-center gap-2 mb-4">
                      <h3 className="text-lg font-semibold">{category.name}</h3>
                      <Button variant="ghost" size="icon" onClick={() => handleEditCategory(category)} className="h-7 w-7">
                          <FilePenLine className="h-4 w-4" />
                      </Button>
                      <div className="flex items-center gap-1">
                          <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleMoveCategory(category.id, 'up')}
                              disabled={catIndex === 0 || movingItemId === category.id}
                              className="h-7 w-7"
                          >
                              <ArrowUp className="h-4 w-4" />
                          </Button>
                          <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleMoveCategory(category.id, 'down')}
                              disabled={catIndex === sortedCategories.length - 1 || movingItemId === category.id}
                              className="h-7 w-7"
                          >
                              <ArrowDown className="h-4 w-4" />
                          </Button>
                      </div>
                      <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive">
                                  <Trash2 className="h-4 w-4" />
                              </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                              <AlertDialogHeader>
                              <AlertDialogTitle>Supprimer la catégorie "{category.name}" ?</AlertDialogTitle>
                              <AlertDialogDescription>
                                  Cette action est irréversible. La catégorie sera définitivement supprimée.
                              </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                              <AlertDialogCancel>Annuler</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDeleteCategory(category.id)} className="bg-destructive hover:bg-destructive/90">Supprimer</AlertDialogAction>
                              </AlertDialogFooter>
                          </AlertDialogContent>
                      </AlertDialog>
                  </div>
                  <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-[80px] hidden sm:table-cell">Image</TableHead>
                            <TableHead>Nom</TableHead>
                            <TableHead className="hidden md:table-cell text-right">Prix</TableHead>
                            <TableHead className="hidden sm:table-cell">Disponibilité</TableHead>
                            <TableHead>
                              <span className="sr-only">Actions</span>
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {productsInCategory.map((product, index) => (
                              <TableRow key={product.id} className={cn(!product.isAvailable && "text-muted-foreground bg-muted/30")}>
                                <TableCell className="hidden sm:table-cell">
                                  <div className="w-12 h-12 relative rounded-md overflow-hidden bg-muted">
                                      {product.imageUrl ? (
                                          <Image
                                              src={product.imageUrl}
                                              alt={product.name}
                                              fill
                                              sizes="48px"
                                              className={cn("object-cover", !product.isAvailable && "filter grayscale")}/>
                                      ) : (
                                          <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">
                                              N/A
                                          </div>
                                      )}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <div className="font-medium">{product.name}</div>
                                  <div className="text-sm text-muted-foreground md:hidden">{product.price.toLocaleString('fr-FR')} FCFA</div>
                                  {!product.isAvailable && <div className="text-xs font-semibold text-destructive">EN RUPTURE</div>}
                                </TableCell>
                                <TableCell className="hidden md:table-cell text-right">{product.price.toLocaleString('fr-FR')} FCFA</TableCell>
                                <TableCell className="hidden sm:table-cell">
                                    <Switch 
                                      checked={product.isAvailable} 
                                      onCheckedChange={(checked) => handleAvailabilityChange(product.id as string, checked)}
                                    />
                                </TableCell>
                                <TableCell>
                                  <div className="flex justify-end items-center">
                                      <div className="flex items-center gap-1 mr-2">
                                          <Button
                                              variant="ghost"
                                              size="icon"
                                              onClick={() => handleMoveProduct(productsInCategory, index, 'up')}
                                              disabled={index === 0 || movingItemId === product.id}
                                              className="h-7 w-7"
                                          >
                                              <ArrowUp className="h-4 w-4" />
                                          </Button>
                                          <Button
                                              variant="ghost"
                                              size="icon"
                                              onClick={() => handleMoveProduct(productsInCategory, index, 'down')}
                                              disabled={index === productsInCategory.length - 1 || movingItemId === product.id}
                                              className="h-7 w-7"
                                          >
                                              <ArrowDown className="h-4 w-4" />
                                          </Button>
                                      </div>
                                      <Button variant="ghost" size="icon" onClick={() => handleOpenProductDialog(product)}><FilePenLine className="h-4 w-4" /></Button>
                                      <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                          <Button variant="ghost" size="icon" className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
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
                                            <AlertDialogAction onClick={() => handleDeleteProduct(product.id as string)} className="bg-destructive hover:bg-destructive/90">Supprimer</AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                      </AlertDialog>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                        </TableBody>
                      </Table>
                  </div>
                </div>
                )
              })}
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

      <Dialog open={!!editingCategory} onOpenChange={(isOpen) => !isOpen && setEditingCategory(null)}>
          <DialogContent>
              <form onSubmit={handleUpdateCategoryName}>
                  <DialogHeader>
                      <DialogTitle>Modifier le nom de la catégorie</DialogTitle>
                      <DialogDescription>
                          Entrez le nouveau nom pour la catégorie "{editingCategory?.name}".
                      </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                      <div className="grid gap-2">
                          <Label htmlFor="edit-category-name">Nouveau nom</Label>
                          <Input
                              id="edit-category-name"
                              value={newCategoryName}
                              onChange={(e) => setNewCategoryName(e.target.value)}
                              required
                          />
                      </div>
                  </div>
                  <DialogFooter>
                      <DialogClose asChild>
                         <Button variant="outline" type="button" onClick={() => setEditingCategory(null)} disabled={isSubmitting}>Annuler</Button>
                      </DialogClose>
                      <Button type="submit" disabled={isSubmitting}>
                          {isSubmitting ? "Enregistrement..." : "Enregistrer"}
                      </Button>
                  </DialogFooter>
              </form>
          </DialogContent>
      </Dialog>
    </>
  );
}

    