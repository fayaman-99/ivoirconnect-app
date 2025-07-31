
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
    getCategoriesAndProducts,
    CategoryWithProducts,
    Category,
    Product
} from "@/lib/database"
import { saveProductAction, deleteProductAction } from "@/lib/actions"
import { PlusCircle, Edit, Trash2 } from "lucide-react"
import Image from "next/image"

// --- Page principale des produits ---
export default function ProductsPage() {
    const { user } = useAuth()
    const [data, setData] = useState<CategoryWithProducts[]>([])
    const [pageIsLoading, setPageIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    
    // --- États pour l'affichage des formulaires ---
    const [showCategoryForm, setShowCategoryForm] = useState(false)
    const [showProductForm, setShowProductForm] = useState(false)

    // État du formulaire d'ajout de catégorie (simplifié pour cet exemple)
    const [categoryName, setCategoryName] = useState("")
    const [isSubmittingCategory, setIsSubmittingCategory] = useState(false)

    // État pour le produit en cours d'édition/création
    const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null)
    const [productImageFile, setProductImageFile] = useState<File | null>(null)
    const [isSubmittingProduct, setIsSubmittingProduct] = useState(false)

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
    
    // --- Gestionnaires de formulaires ---

    const handleOpenProductForm = (product: Partial<Product> | null = null) => {
        if (product) {
            setEditingProduct(product)
        } else {
            // Création d'un nouveau produit
            setEditingProduct({ name: '', description: '', price: 0, categoryId: ''})
        }
        setShowProductForm(true)
        setShowCategoryForm(false)
        setProductImageFile(null)
        setError(null)
    }

    const handleCloseProductForm = () => {
        setShowProductForm(false)
        setEditingProduct(null)
        setProductImageFile(null)
    }

    const handleProductFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        if (!editingProduct) return
        const { name, value } = e.target
        setEditingProduct({ ...editingProduct, [name]: value })
    }
     const handleProductCategoryChange = (value: string) => {
        if (!editingProduct) return;
        setEditingProduct({ ...editingProduct, categoryId: value });
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setError(null);
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            if (!file.type.startsWith("image/")) {
                setError("Le fichier sélectionné n'est pas une image. Veuillez choisir un fichier image (ex: .jpg, .png).");
                setProductImageFile(null);
                e.target.value = ""; 
                return;
            }
            setProductImageFile(file);
        } else {
            setProductImageFile(null);
        }
    }
    
    const handleProductSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!editingProduct || !user) return

        setIsSubmittingProduct(true)
        setError(null)

        const formData = new FormData()
        // On ne peut pas mettre d'objet directement, on stringify
        // C'est ici qu'on s'assure que le userId est bien présent
        const productDataWithUser = { ...editingProduct, userId: user.uid };
        formData.append('productData', JSON.stringify(productDataWithUser))
        
        if (productImageFile) {
            formData.append('imageFile', productImageFile)
        }

        try {
            const result = await saveProductAction(formData)
            if (result.error) {
                throw new Error(result.error)
            }

            await fetchData()
            handleCloseProductForm()
            alert("Produit enregistré avec succès !")
        } catch (err: any) {
             console.error("Erreur détaillée lors de l'enregistrement du produit :", err)
             setError(err.message || "Une erreur est survenue lors de l'enregistrement.")
        } finally {
            setIsSubmittingProduct(false)
        }
    }

    const handleDeleteProduct = async (productId: string) => {
        if (!user || !window.confirm("Êtes-vous sûr de vouloir supprimer ce produit ? Cette action est irréversible.")) return

        setError(null)
        try {
            const result = await deleteProductAction(productId, user.uid)
             if (result.error) {
                throw new Error(result.error)
            }
            await fetchData()
            alert("Produit supprimé avec succès !")
        } catch (err: any) {
             console.error("Erreur détaillée lors de la suppression du produit :", err)
             setError(err.message || "Une erreur est survenue lors de la suppression.")
        }
    }

    const categories: Category[] = data.map(({ id, name, createdAt }) => ({ id, name, createdAt }))

    // --- Rendu du composant ---
    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold md:text-2xl">Produits</h1>
                <div className="flex gap-2">
                     <Button onClick={() => handleOpenProductForm()} disabled={data.length === 0}>
                        <PlusCircle className="mr-2 h-4 w-4" /> 
                        Ajouter un Produit
                    </Button>
                </div>
            </div>

            {error && (
                <Card className="bg-destructive/10 border-destructive">
                    <CardContent className="p-4">
                        <p className="text-sm font-medium text-destructive">{error}</p>
                    </CardContent>
                </Card>
            )}
            
            {/* --- Formulaire d'ajout/modification de produit --- */}
            {showProductForm && editingProduct && (
                 <form onSubmit={handleProductSubmit}>
                    <Card>
                        <CardHeader>
                            <CardTitle>{editingProduct.id ? "Modifier le Produit" : "Nouveau Produit"}</CardTitle>
                            <CardDescription>
                                {editingProduct.id ? "Modifiez les détails de cet article." : "Ajoutez un nouvel article à votre menu."}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="grid gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="product-name">Nom du produit</Label>
                                <Input
                                    id="product-name"
                                    name="name"
                                    value={editingProduct.name || ''}
                                    onChange={handleProductFormChange}
                                    placeholder="Ex: Poulet braisé"
                                    required
                                    disabled={isSubmittingProduct}
                                />
                            </div>
                             <div className="grid gap-2">
                                <Label htmlFor="product-category">Catégorie</Label>
                                <Select
                                    name="categoryId"
                                    value={editingProduct.categoryId || ''}
                                    onValueChange={handleProductCategoryChange}
                                    required
                                    disabled={isSubmittingProduct}
                                >
                                    <SelectTrigger id="product-category">
                                        <SelectValue placeholder="Sélectionnez une catégorie" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {categories.map(cat => (
                                            <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="product-description">Description (optionnel)</Label>
                                <Textarea
                                    id="product-description"
                                    name="description"
                                    value={editingProduct.description || ''}
                                    onChange={handleProductFormChange}
                                    placeholder="Ex: Accompagné d'attiéké et d'une sauce piquante."
                                    disabled={isSubmittingProduct}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="product-price">Prix (FCFA)</Label>
                                <Input
                                    id="product-price"
                                    name="price"
                                    type="number"
                                    value={editingProduct.price || ''}
                                    onChange={handleProductFormChange}
                                    placeholder="Ex: 3500"
                                    required
                                    disabled={isSubmittingProduct}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="product-image">Image (optionnel)</Label>
                                {editingProduct.imageUrl && !productImageFile && (
                                     <Image src={editingProduct.imageUrl} alt="Aperçu actuel" width={100} height={100} className="rounded-md object-cover" />
                                )}
                                <Input
                                    id="product-image"
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageChange}
                                    disabled={isSubmittingProduct}
                                />
                                <p className="text-sm text-muted-foreground">La nouvelle image remplacera l'ancienne.</p>
                            </div>
                        </CardContent>
                        <CardFooter className="flex justify-between">
                             <Button type="submit" disabled={isSubmittingProduct || !editingProduct.name?.trim() || !editingProduct.price || !editingProduct.categoryId}>
                                {isSubmittingProduct ? "Enregistrement..." : "Enregistrer le produit"}
                            </Button>
                             <Button type="button" variant="ghost" onClick={handleCloseProductForm}>
                                Annuler
                            </Button>
                        </CardFooter>
                    </Card>
                </form>
            )}

            {/* --- Affichage des produits --- */}
            {pageIsLoading ? (
                <p>Chargement des produits...</p>
            ) : data.length === 0 && !showCategoryForm && !showProductForm ? (
                <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm py-12">
                    <div className="flex flex-col items-center gap-1 text-center">
                        <h3 className="text-2xl font-bold tracking-tight">Vous n'avez aucun produit</h3>
                        <p className="text-sm text-muted-foreground">
                            Commencez par ajouter une catégorie (non implémenté) pour pouvoir ensuite ajouter vos produits.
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
                                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                                        {category.products.map(product => (
                                            <Card key={product.id} className="flex flex-col">
                                                {product.imageUrl && (
                                                    <div className="relative w-full h-40">
                                                        <Image
                                                            src={product.imageUrl}
                                                            alt={`Image de ${product.name}`}
                                                            fill={true}
                                                            style={{objectFit: 'cover'}}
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
                                                </CardContent>
                                                <CardFooter className="flex gap-2 bg-muted/50 p-2">
                                                    <Button variant="outline" size="sm" onClick={() => handleOpenProductForm(product)}>
                                                        <Edit className="mr-2 h-4 w-4" /> Modifier
                                                    </Button>
                                                    <Button variant="destructive" size="sm" onClick={() => handleDeleteProduct(product.id)}>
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
            )}
        </div>
    )
}

    