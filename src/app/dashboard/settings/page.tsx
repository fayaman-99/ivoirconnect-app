"use client"

import { useState } from "react"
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

export default function SettingsPage() {
  const [name, setName] = useState("Mon Restaurant")
  const [description, setDescription] = useState("Le meilleur restaurant de la ville.")
  const [logo, setLogo] = useState<File | null>(null)

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    console.log("Données à enregistrer :", { name, description, logo })
    // La logique de sauvegarde vers la base de données sera ajoutée ici.
    alert("Vérifiez la console pour voir les données enregistrées !")
  }

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setLogo(e.target.files[0])
    }
  }

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Paramètres de l'établissement</CardTitle>
          <CardDescription>
            Gérez les informations de votre établissement.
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
              <Input id="logo" type="file" className="w-full" onChange={handleLogoChange} accept="image/*" />
            </div>
            <Button type="submit">Enregistrer les modifications</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
