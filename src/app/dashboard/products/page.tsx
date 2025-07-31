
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
    addCategory,
    addProduct,
    getCategoriesAndProducts,
    CategoryWithProducts,
    ProductData,
    Category
} from "@/lib/database"
import { PlusCircle } from "lucide-react"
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

    // État du formulaire d'ajout de catégorie
    const [categoryName, setCategoryName] = useState("")
    const [isSubmittingCategory, setIsSubmittingCategory] = useState(false)

    // État du formulaire d'ajout de produit
    const [productName, setProductName] = useState("")
    const [productDescription, setProductDescription] = useState("")
    const [productPrice, setProductPrice] = useState("")
    const [productCategoryId, setProductCategoryId] = useState("")
    const [productImage, setProductImage] = useState<File | null>(null)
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

    // --- Gestionnaires de soumission ---
    const handleCategorySubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!categoryName.trim() || !user) return
        
        setIsSubmittingCategory(true)
        setError(null)
        try {
            await addCategory(user.uid, categoryName.trim())
            await fetchData() // Rafraîchit les données
            setCategoryName("") // Reset le champ
            setShowCategoryForm(false) // Masque le formulaire
            alert("Catégorie ajoutée avec succès !")
        } catch (error) {
            console.error("Erreur détaillée lors de l'ajout de la catégorie :", error)
            setError("Une erreur est survenue lors de l'ajout de la catégorie. Vérifiez vos règles de sécurité Firestore et votre connexion.")
        } finally {
            setIsSubmittingCategory(false)
        }
    }

    const resetProductForm = () => {
        setProductName("")
        setProductDescription("")
        setProductPrice("")
        setProductCategoryId("")
        setProductImage(null)
        const fileInput = document.getElementById('product-image') as HTMLInputElement;
        if (fileInput) fileInput.value = "";
    }

    const handleProductSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!productName.trim() || !productPrice || !productCategoryId || !user) {
            setError("Le nom, le prix et la catégorie du produit sont obligatoires.")
            return
        }

        setIsSubmittingProduct(true)
        setError(null)
        try {
            const productData: ProductData = {
                name: productName.trim(),
                description: productDescription.trim(),
                price: parseFloat(productPrice),
                categoryId: productCategoryId,
                image: productImage
            }

            await addProduct(user.uid, productData)
            
            await fetchData() // Rafraîchit les données
            
            resetProductForm()
            setShowProductForm(false) // Masque le formulaire
            alert("Produit ajouté avec succès !")

        } catch (error) {
             console.error("Erreur détaillée lors de l'ajout du produit :", error)
             const errorMessage = error instanceof Error ? error.message : "Une erreur est survenue lors de l'ajout du produit."
             setError(errorMessage)
        } finally {
            setIsSubmittingProduct(false)
        }
    }

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setError(null);
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            if (!file.type.startsWith("image/")) {
                setError("Le fichier sélectionné n'est pas une image. Veuillez choisir un fichier image (ex: .jpg, .png).");
                setProductImage(null);
                e.target.value = ""; // Réinitialise le champ de fichier
                return;
            }
            setProductImage(file);
        } else {
            setProductImage(null);
        }
    }

    const categories: Category[] = data.map(({ id, name, createdAt }) => ({ id, name, createdAt }))

    // --- Rendu du composant ---
    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold md:text-2xl">Produits</h1>
                <div className="flex gap-2">
                     <Button onClick={() => { setShowCategoryForm(!showCategoryForm); setShowProductForm(false); }}>
                        <PlusCircle className="mr-2 h-4 w-4" /> 
                        {showCategoryForm ? "Annuler" : "Catégorie"}
                    </Button>
                     <Button onClick={() => { setShowProductForm(!showProductForm); setShowCategoryForm(false); }} disabled={data.length === 0}>
                        <PlusCircle className="mr-2 h-4 w-4" /> 
                        {showProductForm ? "Annuler" : "Produit"}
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

            {/* --- Formulaire d'ajout de catégorie --- */}
            {showCategoryForm && (
                <form onSubmit={handleCategorySubmit}>
                    <Card>
                        <CardHeader>
                            <CardTitle>Nouvelle Catégorie</CardTitle>
                            <CardDescription>Créez une nouvelle section dans votre menu.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="grid gap-2">
                                <Label htmlFor="category-name">Nom de la catégorie</Label>
                                <Input
                                    id="category-name"
                                    value={categoryName}
                                    onChange={(e) => setCategoryName(e.target.value)}
                                    placeholder="Ex: Boissons, Plats chauds..."
                                    required
                                    disabled={isSubmittingCategory}
                                />
                            </div>
                        </CardContent>
                        <CardFooter>
                            <Button type="submit" disabled={isSubmittingCategory || !categoryName.trim()}>
                                {isSubmittingCategory ? "Ajout en cours..." : "Ajouter la catégorie"}
                            </Button>
                        </CardFooter>
                    </Card>
                </form>
            )}
            
            {/* --- Formulaire d'ajout de produit --- */}
            {showProductForm && (
                 <form onSubmit={handleProductSubmit}>
                    <Card>
                        <CardHeader>
                            <CardTitle>Nouveau Produit</CardTitle>
                            <CardDescription>Ajoutez un nouvel article à votre menu.</CardDescription>
                        </CardHeader>
                        <CardContent className="grid gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="product-name">Nom du produit</Label>
                                <Input
                                    id="product-name"
                                    value={productName}
                                    onChange={e => setProductName(e.target.value)}
                                    placeholder="Ex: Poulet braisé"
                                    required
                                    disabled={isSubmittingProduct}
                                />
                            </div>
                             <div className="grid gap-2">
                                <Label htmlFor="product-category">Catégorie</Label>
                                <Select
                                    value={productCategoryId}
                                    onValueChange={setProductCategoryId}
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
                                    value={productDescription}
                                    onChange={e => setProductDescription(e.target.value)}
                                    placeholder="Ex: Accompagné d'attiéké et d'une sauce piquante."
                                    disabled={isSubmittingProduct}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="product-price">Prix (FCFA)</Label>
                                <Input
                                    id="product-price"
                                    type="number"
                                    value={productPrice}
                                    onChange={e => setProductPrice(e.target.value)}
                                    placeholder="Ex: 3500"
                                    required
                                    disabled={isSubmittingProduct}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="product-image">Image (optionnel)</Label>
                                <Input
                                    id="product-image"
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageChange}
                                    disabled={isSubmittingProduct}
                                />
                            </div>
                        </CardContent>
                        <CardFooter>
                             <Button type="submit" disabled={isSubmittingProduct || !productName.trim() || !productPrice || !productCategoryId}>
                                {isSubmittingProduct ? "Ajout en cours..." : "Ajouter le produit"}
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
                            Commencez par ajouter une catégorie pour pouvoir ensuite ajouter vos produits.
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
                                            <Card key={product.id}>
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
                                                <CardHeader>
                                                    <CardTitle className="text-lg">{product.name}</CardTitle>
                                                </CardHeader>
                                                <CardContent>
                                                    {product.description && (
                                                         <p className="text-sm text-muted-foreground mb-2">{product.description}</p>
                                                    )}
                                                    <p className="font-semibold">{product.price} FCFA</p>
                                                </CardContent>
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
