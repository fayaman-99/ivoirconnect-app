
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
import { getEstablishmentSettings, getCategories } from "@/lib/client-database"
import { saveEstablishmentSettingsAction, saveCategoryAction, deleteCategoryAction } from "@/lib/actions"
import { Copy, ExternalLink, PlusCircle, Trash2, Sparkles } from "lucide-react"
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
import { suggestDescription } from "@/lib/ai"

export default function SettingsPage() {
  const { user, loading: authLoading } = useAuth()
  
  // State for establishment settings
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [location, setLocation] = useState("")
  const [hours, setHours] = useState("")
  const [whatsappNumber, setWhatsappNumber] = useState("")
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string | null>(null)
  const [isLoadingSettings, setIsLoadingSettings] = useState(false)
  const [currentSlug, setCurrentSlug] = useState<string | undefined>("")
  
  // State for categories
  const [categories, setCategories] = useState<{id: string, name: string}[]>([])
  const [newCategoryName, setNewCategoryName] = useState("")
  const [isLoadingCategories, setIsLoadingCategories] = useState(false)
  const [categoryToDelete, setCategoryToDelete] = useState<{id: string, name: string} | null>(null)

  // State for AI
  const [isSuggesting, setIsSuggesting] = useState(false);


  // General state
  const [initialLoading, setInitialLoading] = useState(true)
  const [publicUrl, setPublicUrl] = useState("")
  const [error, setError] = useState<string | null>(null)


  const fetchPageData = async () => {
    if (!user) return;
    setInitialLoading(true);
    setError(null);
    try {
      const [settings, userCategories] = await Promise.all([
        getEstablishmentSettings(user.uid),
        getCategories(user.uid)
      ]);
      
      if (settings) {
        setName(settings.name || "");
        setDescription(settings.description || "");
        setLocation(settings.location || "");
        setHours(settings.hours || "");
        setWhatsappNumber(settings.whatsappNumber || "");
        setLogoPreview(settings.logoUrl || null);
        setCurrentSlug(settings.slug);
      }
      setCategories(userCategories);

    } catch (error) {
      console.error("Erreur lors de la récupération des données:", error);
      setError("Erreur lors de la récupération des données de la page.");
    } finally {
      setInitialLoading(false);
    }
  };


  useEffect(() => {
    if (user) {
      fetchPageData()
    } else if (!authLoading) {
      setInitialLoading(false);
    }
  }, [user, authLoading]);

  useEffect(() => {
    if (currentSlug) {
      const url = `${window.location.origin}/menu/${currentSlug}`
      setPublicUrl(url)
    }
  }, [currentSlug]);


  const handleSettingsSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!user) {
        setError("Vous devez être connecté pour enregistrer les modifications.")
        return
    }
    setIsLoadingSettings(true)
    setError(null);
    
    const formData = new FormData()
    const settingsData = { name, description, location, hours, whatsappNumber }
    formData.append("settings", JSON.stringify(settingsData))
    if (logoFile) {
        formData.append("logoFile", logoFile)
    }

    try {
      const result = await saveEstablishmentSettingsAction(formData, user.uid);
      if (result.error) throw new Error(result.error);
      
      if(result.newLogoUrl) {
        setLogoPreview(`${result.newLogoUrl}?t=${new Date().getTime()}`);
      }
      if (result.newSlug) {
        setCurrentSlug(result.newSlug);
      }
      setLogoFile(null); 
      const fileInput = document.getElementById('logo') as HTMLInputElement;
      if (fileInput) fileInput.value = "";
      
      alert("Paramètres enregistrés avec succès !")
    } catch (error: any) {
      console.error("Erreur lors de l'enregistrement :", error)
      setError("Paramètres: " + error.message)
    } finally {
      setIsLoadingSettings(false)
    }
  }

  const handleCategorySubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user || !newCategoryName.trim()) return;

    setIsLoadingCategories(true);
    setError(null);
    try {
        const result = await saveCategoryAction({ name: newCategoryName }, user.uid);
        if (result.error) throw new Error(result.error);
        
        setNewCategoryName('');
        await fetchPageData(); // Re-fetch all data to get the new category
        alert("Catégorie ajoutée avec succès !");

    } catch(err: any) {
        console.error("Erreur ajout catégorie:", err);
        setError("Catégories: " + err.message);
    } finally {
        setIsLoadingCategories(false);
    }
  }

   const handleDeleteCategory = async () => {
    if (!user || !categoryToDelete) return;
    setIsLoadingCategories(true);
    setError(null);
    try {
      const result = await deleteCategoryAction(categoryToDelete.id, user.uid);
      if (result.error) throw new Error(result.error);
      
      setCategoryToDelete(null);
      await fetchPageData();
      alert(`La catégorie "${categoryToDelete.name}" et ses produits ont été supprimés.`);
    } catch (err: any) {
      console.error("Erreur suppression catégorie:", err);
      setError("Catégories: " + err.message);
    } finally {
      setIsLoadingCategories(false);
      setCategoryToDelete(null);
    }
  }


  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      setLogoFile(file)
      setLogoPreview(URL.createObjectURL(file));
    }
  }

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(publicUrl)
    alert("Lien copié dans le presse-papiers !")
  }

  const handleSuggestDescription = async () => {
    if (!name) {
        alert("Veuillez d'abord entrer le nom de l'établissement.");
        return;
    }
    setIsSuggesting(true);
    setError(null);
    try {
        const result = await suggestDescription(name);
        if (result.error) throw new Error(result.error);
        setDescription(result.description || "");
    } catch(err: any) {
        setError("IA: " + err.message);
    } finally {
        setIsSuggesting(false);
    }
  }
  
  if (initialLoading) {
      return <div className="p-4">Chargement des paramètres...</div>
  }

  return (
    <>
    <div className="grid gap-6">
       {error && (
        <Card className="bg-destructive/10 border-destructive">
          <CardContent className="p-4">
            <p className="text-sm font-medium text-destructive">{error}</p>
          </CardContent>
        </Card>
      )}

       <Card>
        <CardHeader>
            <CardTitle>Votre Lien Public</CardTitle>
            <CardDescription>
                C'est le lien unique de votre menu digital que vous pouvez partager avec vos clients.
            </CardDescription>
        </CardHeader>
        <CardContent>
            <div className="flex w-full items-center space-x-2">
                <Input value={publicUrl} readOnly />
                <Button variant="secondary" size="icon" onClick={handleCopyUrl} aria-label="Copier le lien" disabled={!publicUrl}>
                    <Copy className="h-4 w-4" />
                </Button>
                <Button variant="secondary" size="icon" asChild disabled={!publicUrl}>
                    <a href={publicUrl} target="_blank" rel="noopener noreferrer" aria-label="Voir la page">
                        <ExternalLink className="h-4 w-4" />
                    </a>
                </Button>
            </div>
        </CardContent>
      </Card>

      <form id="settings-form" onSubmit={handleSettingsSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Informations sur l'établissement</CardTitle>
            <CardDescription>
              Gérez les informations de base de votre établissement.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6">
              <div className="grid gap-3">
                <Label htmlFor="name">Nom de l'établissement</Label>
                <Input id="name" type="text" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="grid gap-3">
                <div className="flex justify-between items-center">
                    <Label htmlFor="description">Description</Label>
                    <Button type="button" variant="ghost" size="sm" onClick={handleSuggestDescription} disabled={isSuggesting}>
                       <Sparkles className="h-4 w-4 mr-2" />
                       {isSuggesting ? "Génération..." : "Suggérer avec l'IA"}
                    </Button>
                </div>
                <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div className="grid gap-3">
                  <Label htmlFor="location">Adresse de l'établissement</Label>
                  <Input id="location" type="text" placeholder="Ex: Cocody, Angré 7ème tranche..." value={location} onChange={(e) => setLocation(e.target.value)} />
              </div>
              <div className="grid gap-3">
                <Label htmlFor="whatsapp">Numéro WhatsApp</Label>
                <Input id="whatsapp" type="text" placeholder="+225..." value={whatsappNumber} onChange={(e) => setWhatsappNumber(e.target.value)} />
              </div>
               <div className="grid gap-3">
                <Label htmlFor="logo">Logo</Label>
                {logoPreview && <img src={logoPreview} alt="Aperçu du logo" className="w-32 h-32 object-cover rounded-md" />}
                <Input id="logo" type="file" onChange={handleLogoChange} accept="image/*" />
              </div>
               <div className="grid gap-3">
                <Label htmlFor="hours">Horaires d'ouverture</Label>
                <Textarea id="hours" placeholder="Ex: Lundi - Vendredi: 9h - 18h..." value={hours} onChange={(e) => setHours(e.target.value)} />
              </div>
          </CardContent>
        </Card>
      </form>

      <Card>
        <CardHeader>
          <CardTitle>Catégories de produits</CardTitle>
          <CardDescription>Gérez les catégories de votre menu. Les produits doivent appartenir à une catégorie.</CardDescription>
        </CardHeader>
        <CardContent>
            <form onSubmit={handleCategorySubmit} className="flex items-center gap-2 mb-4">
                <Input
                    type="text"
                    placeholder="Nom de la nouvelle catégorie"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    disabled={isLoadingCategories}
                />
                <Button type="submit" disabled={isLoadingCategories || !newCategoryName.trim()}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Ajouter
                </Button>
            </form>
            <div className="space-y-2">
                {categories.length > 0 ? (
                    categories.map(cat => (
                        <div key={cat.id} className="flex items-center justify-between p-2 rounded-md bg-muted/50">
                            <span>{cat.name}</span>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="text-destructive hover:text-destructive"
                                onClick={() => setCategoryToDelete(cat)}
                                disabled={isLoadingCategories}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                    ))
                ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">Aucune catégorie créée pour le moment.</p>
                )}
            </div>
        </CardContent>
      </Card>
      
      <div className="flex justify-end">
        <Button type="submit" form="settings-form" disabled={isLoadingSettings} size="lg">
          {isLoadingSettings ? 'Enregistrement...' : 'Enregistrer les modifications'}
        </Button>
      </div>
    </div>
    <AlertDialog open={!!categoryToDelete} onOpenChange={(open) => !open && setCategoryToDelete(null)}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Êtes-vous absolument sûr ?</AlertDialogTitle>
                <AlertDialogDescription>
                    Cette action est irréversible. La suppression de la catégorie 
                    <span className="font-bold"> "{categoryToDelete?.name}" </span>
                    entraînera la suppression définitive de tous les produits qu'elle contient.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setCategoryToDelete(null)}>Annuler</AlertDialogCancel>
                <AlertDialogAction
                    onClick={handleDeleteCategory}
                    className="bg-destructive hover:bg-destructive/90"
                    disabled={isLoadingCategories}
                >
                    {isLoadingCategories ? "Suppression..." : "Oui, supprimer"}
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
    </>
  )
}
