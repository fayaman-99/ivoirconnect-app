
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
  CardFooter
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
    addCategory,
    addProduct,
    getCategoriesAndProducts,
    CategoryWithProducts
} from "@/lib/database"
import { PlusCircle } from "lucide-react"

// --- Formulaire d'ajout de catégorie ---
function AddCategoryForm({ onCategoryAdded }: { onCategoryAdded: () => void }) {
    const { user } = useAuth()
    const [name, setName] = useState("")
    const [isLoading, setIsLoading] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!user || !name.trim()) return
        setIsLoading(true)
        try {
            await addCategory(user.uid, name.trim())
            alert("Catégorie ajoutée !")
            setName("")
            onCategoryAdded() // Callback pour rafraîchir la liste
        } catch (error) {
            console.error(error)
            alert("Erreur lors de l'ajout de la catégorie.")
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Nouvelle Catégorie</CardTitle>
                <CardDescription>Créez une nouvelle section dans votre menu.</CardDescription>
            </CardHeader>
            <form onSubmit={handleSubmit}>
                <CardContent>
                    <div className="grid gap-2">
                        <Label htmlFor="category-name">Nom de la catégorie</Label>
                        <Input
                            id="category-name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Ex: Boissons, Plats chauds..."
                            required
                        />
                    </div>
                </CardContent>
                <CardFooter>
                    <Button type="submit" disabled={isLoading}>
                        {isLoading ? "Ajout..." : "Ajouter la catégorie"}
                    </Button>
                </CardFooter>
            </form>
        </Card>
    )
}

// --- Formulaire d'ajout de produit ---
function AddProductForm({ categories, onProductAdded }: { categories: CategoryWithProducts[], onProductAdded: () => void }) {
    const { user } = useAuth()
    const [name, setName] = useState("")
    const [description, setDescription] = useState("")
    const [price, setPrice] = useState("")
    const [categoryId, setCategoryId] = useState("")
    const [isLoading, setIsLoading] = useState(false)

    useEffect(() => {
        // Pré-sélectionner la première catégorie si elle existe
        if (categories.length > 0 && !categoryId) {
            setCategoryId(categories[0].id)
        }
    }, [categories, categoryId])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!user || !name.trim() || !price || !categoryId) {
            alert("Veuillez remplir tous les champs obligatoires.")
            return
        }
        setIsLoading(true)
        try {
            await addProduct(user.uid, {
                name,
                description,
                price: parseFloat(price),
                categoryId,
                imageUrl: "", // Pour l'instant, pas de gestion d'image
                imagePath: ""
            })
            alert("Produit ajouté !")
            setName("")
            setDescription("")
            setPrice("")
            onProductAdded()
        } catch (error) {
            console.error(error)
            alert("Erreur lors de l'ajout du produit.")
        } finally {
            setIsLoading(false)
        }
    }
    
    if (categories.length === 0) {
        return (
             <Card>
                <CardHeader>
                    <CardTitle>Ajouter un Produit</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">
                        Vous devez d'abord créer au moins une catégorie avant de pouvoir ajouter un produit.
                    </p>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Nouveau Produit</CardTitle>
                <CardDescription>Ajoutez un nouvel article à votre menu.</CardDescription>
            </CardHeader>
            <form onSubmit={handleSubmit}>
                <CardContent className="grid gap-4">
                    <div className="grid gap-2">
                        <Label htmlFor="product-category">Catégorie</Label>
                        <select
                            id="product-category"
                            value={categoryId}
                            onChange={(e) => setCategoryId(e.target.value)}
                            className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-transparent px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            required
                        >
                             {/* On s'assure que la valeur de la première catégorie est bien définie */}
                            {categories.length > 0 && !categoryId && setCategoryId(categories[0].id)}
                            {categories.map(cat => (
                                <option key={cat.id} value={cat.id}>{cat.name}</option>
                            ))}
                        </select>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="product-name">Nom du produit</Label>
                        <Input id="product-name" value={name} onChange={(e) => setName(e.target.value)} required />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="product-price">Prix (en FCFA)</Label>
                        <Input id="product-price" type="number" value={price} onChange={(e) => setPrice(e.target.value)} required />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="product-description">Description (facultatif)</Label>
                        <Textarea id="product-description" value={description} onChange={(e) => setDescription(e.target.value)} />
                    </div>
                </CardContent>
                <CardFooter>
                     <Button type="submit" disabled={isLoading}>
                        {isLoading ? "Ajout..." : "Ajouter le produit"}
                    </Button>
                </CardFooter>
            </form>
        </Card>
    )
}

// --- Page principale des produits ---
export default function ProductsPage() {
    const { user } = useAuth()
    const [data, setData] = useState<CategoryWithProducts[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [showCategoryForm, setShowCategoryForm] = useState(false)
    const [showProductForm, setShowProductForm] = useState(false)

    const fetchData = async () => {
        if (!user) return
        setIsLoading(true)
        try {
            const categoriesAndProducts = await getCategoriesAndProducts(user.uid)
            setData(categoriesAndProducts)
        } catch (error) {
            console.error("Erreur lors de la récupération des données:", error)
        } finally {
            setIsLoading(false)
        }
    }

    useEffect(() => {
       if(user) {
         fetchData()
       }
    }, [user])

    const handleDataChanged = () => {
        setShowCategoryForm(false)
        setShowProductForm(false)
        fetchData()
    }
    
    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold md:text-2xl">Produits</h1>
                <div className="flex gap-2">
                     <Button onClick={() => { setShowCategoryForm(!showCategoryForm); setShowProductForm(false); }}>
                        <PlusCircle className="mr-2 h-4 w-4" /> Ajouter une catégorie
                    </Button>
                     <Button onClick={() => { setShowProductForm(!showProductForm); setShowCategoryForm(false); }}>
                        <PlusCircle className="mr-2 h-4 w-4" /> Ajouter un produit
                    </Button>
                </div>
            </div>

            {showCategoryForm && <AddCategoryForm onCategoryAdded={handleDataChanged} />}
            {showProductForm && <AddProductForm categories={data} onProductAdded={handleDataChanged} />}

            {isLoading ? (
                <p>Chargement des produits...</p>
            ) : data.length === 0 ? (
                <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm py-12">
                    <div className="flex flex-col items-center gap-1 text-center">
                        <h3 className="text-2xl font-bold tracking-tight">Vous n'avez aucun produit</h3>
                        <p className="text-sm text-muted-foreground">
                            Commencez par ajouter une catégorie, puis vos produits.
                        </p>
                    </div>
                </div>
            ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {data.map(category => (
                        <Card key={category.id}>
                            <CardHeader>
                                <CardTitle>{category.name}</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {category.products.length > 0 ? (
                                    <ul className="space-y-2">
                                        {category.products.map(product => (
                                            <li key={product.id} className="flex justify-between">
                                                <span>{product.name}</span>
                                                <span className="font-semibold">{product.price} FCFA</span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-sm text-muted-foreground">Aucun produit dans cette catégorie.</p>
                                )}
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    )
}
