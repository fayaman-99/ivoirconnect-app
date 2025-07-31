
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
    CategoryWithProducts,
    ProductData
} from "@/lib/database"
import { PlusCircle } from "lucide-react"

// --- Formulaire d'ajout de catégorie ---
function AddCategoryForm({ userId, onSuccess }: { userId: string, onSuccess: () => void }) {
    const [name, setName] = useState("")
    const [isLoading, setIsLoading] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!name.trim() || !userId) return
        
        setIsLoading(true)
        try {
            await addCategory(userId, name.trim())
            alert("Catégorie ajoutée !")
            setName("") // Reset le champ
            onSuccess() // Notifie le parent que l'opération a réussi
        } catch (error) {
            console.error(error)
            alert("Erreur lors de l'ajout de la catégorie.")
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <form onSubmit={handleSubmit}>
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
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Ex: Boissons, Plats chauds..."
                            required
                            disabled={isLoading}
                        />
                    </div>
                </CardContent>
                <CardFooter>
                    <Button type="submit" disabled={isLoading || !name.trim()}>
                        {isLoading ? "Ajout..." : "Ajouter la catégorie"}
                    </Button>
                </CardFooter>
            </Card>
        </form>
    )
}

// --- Page principale des produits ---
export default function ProductsPage() {
    const { user } = useAuth()
    const [data, setData] = useState<CategoryWithProducts[]>([])
    const [pageIsLoading, setPageIsLoading] = useState(true)
    const [showCategoryForm, setShowCategoryForm] = useState(false)
    const [showProductForm, setShowProductForm] = useState(false)

    const fetchData = async () => {
        if (!user) return
        setPageIsLoading(true)
        try {
            const categoriesAndProducts = await getCategoriesAndProducts(user.uid)
            setData(categoriesAndProducts)
        } catch (error) {
            console.error("Erreur lors de la récupération des données:", error)
        } finally {
            setPageIsLoading(false)
        }
    }

    // Effet pour charger les données initiales
    useEffect(() => {
       if (user) {
         fetchData()
       } else {
         setPageIsLoading(false)
       }
    }, [user])

    // Fonction appelée par le formulaire enfant après un ajout réussi
    const handleDataChanged = () => {
      fetchData() // Rafraîchit les données
      setShowCategoryForm(false) // Masque le formulaire
      setShowProductForm(false) // Masque l'autre formulaire aussi
    }
    
    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold md:text-2xl">Produits</h1>
                <div className="flex gap-2">
                     <Button onClick={() => { setShowCategoryForm(!showCategoryForm); setShowProductForm(false); }}>
                        <PlusCircle className="mr-2 h-4 w-4" /> 
                        {showCategoryForm ? "Annuler" : "Ajouter une catégorie"}
                    </Button>
                     <Button onClick={() => { setShowProductForm(!showProductForm); setShowCategoryForm(false); }} disabled={data.length === 0}>
                        <PlusCircle className="mr-2 h-4 w-4" /> 
                        {showProductForm ? "Annuler" : "Ajouter un produit"}
                    </Button>
                </div>
            </div>

            {showCategoryForm && user && (
                <AddCategoryForm 
                    userId={user.uid}
                    onSuccess={handleDataChanged}
                />
            )}
            
            {showProductForm && (
                 <Card>
                    <CardHeader>
                        <CardTitle>Nouveau Produit</CardTitle>
                        <CardDescription>Bientôt disponible !</CardDescription>
                    </CardHeader>
                </Card>
            )}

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
