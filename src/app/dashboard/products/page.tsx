
"use client"

import { useState, useEffect, useTransition } from "react"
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

// --- Formulaire d'ajout de catégorie (Composant contrôlé) ---
function AddCategoryForm({ 
    onSubmit, 
    isLoading,
    name,
    setName
} : { 
    onSubmit: (e: React.FormEvent) => Promise<void>, 
    isLoading: boolean,
    name: string,
    setName: (name: string) => void
}) {
    return (
        <form onSubmit={onSubmit}>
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

    // State pour le formulaire de catégorie
    const [categoryName, setCategoryName] = useState("")
    const [isSubmittingCategory, setIsSubmittingCategory] = useState(false)

    // State pour le formulaire de produit (à venir)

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

    useEffect(() => {
       if(user) {
         fetchData()
       } else {
         setPageIsLoading(false);
       }
    }, [user])

    const handleCategorySubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!categoryName.trim() || !user) return
        
        setIsSubmittingCategory(true)
        try {
            await addCategory(user.uid, categoryName.trim())
            alert("Catégorie ajoutée !")
            setCategoryName("") // Reset le champ
            setShowCategoryForm(false); // Masque le formulaire
            await fetchData() // Rafraîchit les données
        } catch (error) {
            console.error(error)
            alert("Erreur lors de l'ajout de la catégorie.")
        } finally {
            setIsSubmittingCategory(false)
        }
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

            {showCategoryForm && (
                <AddCategoryForm 
                    onSubmit={handleCategorySubmit}
                    isLoading={isSubmittingCategory}
                    name={categoryName}
                    setName={setCategoryName}
                />
            )}
            
            {/* Le formulaire produit sera ajouté ici */}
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
            ) : data.length === 0 && !showCategoryForm ? (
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
