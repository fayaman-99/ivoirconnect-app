
"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/lib/auth"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card"
import {
    getCategoriesAndProducts,
    Category
} from "@/lib/client-database"
import { CategoryWithProducts, Product } from "@/lib/interfaces"
import { PlusCircle, Edit, Trash2 } from "lucide-react"
import Image from "next/image"
import { ProductForm } from "@/components/ProductForm"
import { ProductFormData } from "@/lib/interfaces"
import { cn } from "@/lib/utils"
import { deleteProductAction } from "@/lib/actions"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

// --- Page principale des produits ---
export default function ProductsPage() {
    const { user } = useAuth()
    const [data, setData] = useState<CategoryWithProducts[]>([])
    const [pageIsLoading, setPageIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    
    // --- État pour le produit en cours d'édition/création ---
    const [editingProduct, setEditingProduct] = useState<Product | ProductFormData | null>(null)
    const [productToDelete, setProductToDelete] = useState<Product | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);


    // --- Fonctions de données ---
    const fetchData = async () => {
        if (!user) return
        setPageIsLoading(true)
        setError(null)
        try {
            const categoriesAndProducts = await getCategoriesAndProducts(user.uid)
            setData(categoriesAndProducts)
        } catch (error) {
            console.error("Erreur lors de la récupération des données:", error)
            setError("Une erreur est survenue lors du chargement des données. Veuillez rafraîchir la page.")
        } finally {
            setPageIsLoading(false)
        }
    }

    useEffect(() => {
       if (user) {
         fetchData()
       }
    }, [user])
    
    // --- Gestionnaires d'événements ---

    const handleOpenProductForm = (product: Product | null = null) => {
        if (product) {
            setEditingProduct(product)
        } else {
             if (!user) return;
            // Création d'un nouveau produit
            setEditingProduct({ 
                name: '', 
                description: '', 
                price: 0, 
                categoryId: '',
                isOutOfStock: false,
                imageUrl: '',
                imagePath: ''
            })
        }
        setError(null)
    }

    const handleCloseProductForm = () => {
        setEditingProduct(null)
    }
    
    const handleSaveSuccess = async () => {
        handleCloseProductForm();
        await fetchData();
        // Optionnel: afficher une notification de succès
        alert("Produit enregistré avec succès !");
    }

    const handleDeleteProduct = async () => {
        if (!user || !productToDelete) return;

        setIsDeleting(true);
        setError(null);
        try {
            const result = await deleteProductAction(productToDelete.id, user.uid);
            if (result.error) throw new Error(result.error);
            
            setProductToDelete(null);
            await fetchData();
            alert(`Le produit "${productToDelete.name}" a été supprimé.`);
        } catch (err: any) {
            console.error("Erreur suppression produit:", err);
            setError(err.message || "Une erreur est survenue lors de la suppression.");
        } finally {
            setIsDeleting(false);
            setProductToDelete(null);
        }
    }


    const categories: Category[] = data.map(({ id, name, createdAt }) => ({ id, name, createdAt }))
    const hasCategories = categories.length > 0;

    // --- Rendu du composant ---
    if (pageIsLoading) {
        return <p>Chargement des produits...</p>
    }

    return (
        <>
        <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold md:text-2xl">Produits</h1>
                <Button onClick={() => handleOpenProductForm()} disabled={!hasCategories || !!editingProduct}>
                    <PlusCircle className="mr-2 h-4 w-4" /> 
                    Ajouter
                </Button>
            </div>
             {!hasCategories && !editingProduct && (
                <div className="text-center p-4 bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 rounded-md">
                    <p className="font-bold">Action requise</p>
                    <p>Vous devez d'abord créer au moins une catégorie dans l'onglet "Paramètres" avant de pouvoir ajouter des produits.</p>
                </div>
            )}

            {error && (
                <Card className="bg-destructive/10 border-destructive">
                    <CardContent className="p-4">
                        <p className="text-sm font-medium text-destructive">{error}</p>
                    </CardContent>
                </Card>
            )}
            
            {/* --- Formulaire d'ajout/modification de produit --- */}
            {editingProduct && user && (
                 <ProductForm 
                    productInitial={editingProduct as ProductFormData}
                    categories={categories}
                    onSave={handleSaveSuccess}
                    onCancel={handleCloseProductForm}
                    userId={user.uid}
                 />
            )}

            {/* --- Affichage des produits --- */}
            {!editingProduct && (
                !hasCategories && data.length === 0 ? (
                    <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm py-12">
                        <div className="flex flex-col items-center gap-1 text-center px-4">
                            <h3 className="text-2xl font-bold tracking-tight">Commencez par créer une catégorie</h3>
                            <p className="text-sm text-muted-foreground">
                                Allez dans l'onglet "Paramètres" pour ajouter votre première catégorie de produits.
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="grid gap-8">
                        {data.map(category => (
                            <Card key={category.id} className="overflow-hidden">
                                <CardHeader>
                                    <CardTitle>{category.name}</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {category.products.length > 0 ? (
                                        <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                                            {category.products.map(product => (
                                                <Card key={product.id} className={cn("flex flex-col", product.isOutOfStock && "opacity-50")}>
                                                    {product.imageUrl && (
                                                        <div className="relative w-full h-40">
                                                            <Image
                                                                src={product.imageUrl}
                                                                alt={`Image de ${product.name}`}
                                                                fill={true}
                                                                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                                                style={{objectFit: 'cover'}}
                                                                className="rounded-t-lg"
                                                            />
                                                        </div>
                                                    )}
                                                    <CardHeader className="flex-grow">
                                                        <CardTitle className="text-lg">{product.name}</CardTitle>
                                                         {product.description && (
                                                             <p className="text-sm text-muted-foreground mt-1">{product.description}</p>
                                                        )}
                                                    </CardHeader>
                                                    <CardContent>
                                                        <p className="font-semibold">{product.price} FCFA</p>
                                                        {product.isOutOfStock && (
                                                            <p className="text-sm font-bold text-destructive mt-2">EN RUPTURE</p>
                                                        )}
                                                    </CardContent>
                                                    <CardFooter className="flex justify-between bg-muted/50 p-2">
                                                        <Button variant="outline" size="sm" onClick={() => handleOpenProductForm(product)}>
                                                            <Edit className="mr-2 h-4 w-4" /> Modifier
                                                        </Button>
                                                        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => setProductToDelete(product)}>
                                                            <Trash2 className="mr-2 h-4 w-4" /> Supprimer
                                                        </Button>
                                                    </CardFooter>
                                                </Card>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-sm text-muted-foreground px-6 pb-4">Aucun produit dans cette catégorie.</p>
                                    )}
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )
            )}
        </div>
        <AlertDialog open={!!productToDelete} onOpenChange={(open) => !open && setProductToDelete(null)}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Êtes-vous sûr ?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Cette action est irréversible et supprimera définitivement le produit 
                        <span className="font-bold"> "{productToDelete?.name}"</span>.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => setProductToDelete(null)}>Annuler</AlertDialogCancel>
                    <AlertDialogAction
                        onClick={handleDeleteProduct}
                        className="bg-destructive hover:bg-destructive/90"
                        disabled={isDeleting}
                    >
                         {isDeleting ? "Suppression..." : "Oui, supprimer"}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
        </>
    )
}
