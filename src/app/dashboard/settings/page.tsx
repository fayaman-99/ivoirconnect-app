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
import { getEstablishmentSettings, saveEstablishmentSettings } from "@/lib/database"

export default function SettingsPage() {
  const { user, loading: authLoading } = useAuth()
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [logo, setLogo] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)

  useEffect(() => {
    if (user) {
      const fetchSettings = async () => {
        setInitialLoading(true);
        try {
          const settings = await getEstablishmentSettings(user.uid);
          if (settings) {
            setName(settings.name || "");
            setDescription(settings.description || "");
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
    try {
      const { newLogoUrl } = await saveEstablishmentSettings(user.uid, { name, description, logoFile: logo })
      // Si un nouveau logo a été uploadé, met à jour l'aperçu avec la nouvelle URL permanente
      if(newLogoUrl) {
        setLogoPreview(newLogoUrl);
        setLogo(null); // Réinitialise le fichier en attente après l'upload
      }
      alert("Paramètres enregistrés avec succès !")
    } catch (error) {
      console.error("Erreur lors de l'enregistrement :", error)
      alert("Une erreur est survenue lors de l'enregistrement.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      setLogo(file)
      // Crée un aperçu local temporaire
      setLogoPreview(URL.createObjectURL(file));
    }
  }
  
  if (initialLoading) {
      return <div>Chargement des paramètres...</div>
  }

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Paramètres de l'établissement</CardTitle>
          <CardDescription>
            Gérez les informations de votre établissement. Celles-ci seront visibles par vos clients.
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
            <Button type="submit" disabled={isLoading || authLoading}>
              {isLoading ? 'Enregistrement...' : 'Enregistrer les modifications'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
