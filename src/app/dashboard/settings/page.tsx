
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
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { getEstablishmentSettings } from "@/lib/database"
import { saveEstablishmentSettingsAction } from "@/lib/actions"
import { Copy, ExternalLink } from "lucide-react"

export default function SettingsPage() {
  const { user, loading: authLoading } = useAuth()
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [hours, setHours] = useState("")
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [publicUrl, setPublicUrl] = useState("")

  useEffect(() => {
    if (user) {
      const url = `${window.location.origin}/menu/${user.uid}`
      setPublicUrl(url)

      const fetchSettings = async () => {
        setInitialLoading(true);
        try {
          const settings = await getEstablishmentSettings(user.uid);
          if (settings) {
            setName(settings.name || "");
            setDescription(settings.description || "");
            setHours(settings.hours || "");
            setLogoPreview(settings.logoUrl || null);
          }
        } catch (error) {
          console.error("Erreur lors de la récupération des paramètres:", error);
          alert("Erreur lors de la récupération des paramètres.");
        } finally {
            setInitialLoading(false)
        }
      };
      fetchSettings();
    } else if (!authLoading) {
        setInitialLoading(false);
    }
  }, [user, authLoading]);


  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!user) {
        alert("Vous devez être connecté pour enregistrer les modifications.")
        return
    }
    setIsLoading(true)
    
    const formData = new FormData()
    const settingsData = { name, description, hours }
    formData.append("settings", JSON.stringify(settingsData))
    if (logoFile) {
        formData.append("logoFile", logoFile)
    }

    try {
      const result = await saveEstablishmentSettingsAction(formData, user.uid);
      if (result.error) {
          throw new Error(result.error);
      }
      
      if(result.newLogoUrl) {
        setLogoPreview(`${result.newLogoUrl}?t=${new Date().getTime()}`);
      }
      setLogoFile(null); 
      const fileInput = document.getElementById('logo') as HTMLInputElement;
      if (fileInput) fileInput.value = "";
      
      alert("Paramètres enregistrés avec succès !")
    } catch (error: any) {
      console.error("Erreur lors de l'enregistrement :", error)
      alert("Une erreur est survenue lors de l'enregistrement: " + error.message)
    } finally {
      setIsLoading(false)
    }
  }

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      setLogoFile(file)
      // Crée un aperçu local temporaire
      setLogoPreview(URL.createObjectURL(file));
    }
  }

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(publicUrl)
    alert("Lien copié dans le presse-papiers !")
  }
  
  if (initialLoading) {
      return <div className="p-4">Chargement des paramètres...</div>
  }

  return (
    <div className="grid gap-6">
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
                <Button variant="secondary" size="icon" onClick={handleCopyUrl} aria-label="Copier le lien">
                    <Copy className="h-4 w-4" />
                </Button>
                <Button variant="secondary" size="icon" asChild>
                    <a href={publicUrl} target="_blank" rel="noopener noreferrer" aria-label="Voir la page">
                        <ExternalLink className="h-4 w-4" />
                    </a>
                </Button>
            </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Informations sur l'établissement</CardTitle>
          <CardDescription>
            Gérez les informations de base de votre établissement.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="grid gap-6">
            <div className="grid gap-3">
              <Label htmlFor="name">Nom de l'établissement</Label>
              <Input
                id="name"
                type="text"
                className="w-full"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-3">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                className="w-full"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
             <div className="grid gap-3">
              <Label htmlFor="logo">Logo</Label>
              {logoPreview && <img src={logoPreview} alt="Aperçu du logo" className="w-32 h-32 object-cover rounded-md" />}
              <Input id="logo" type="file" className="w-full" onChange={handleLogoChange} accept="image/*" />
              <p className="text-sm text-muted-foreground">Téléchargez le logo de votre établissement.</p>
            </div>
             <div className="grid gap-3">
              <Label htmlFor="hours">Horaires d'ouverture</Label>
              <Textarea
                id="hours"
                placeholder="Ex: Lundi - Vendredi: 9h - 18h..."
                className="w-full"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Enregistrement...' : 'Enregistrer les modifications'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
