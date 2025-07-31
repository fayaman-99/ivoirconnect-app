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

export default function SettingsPage() {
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
          <form className="grid gap-6">
            <div className="grid gap-3">
              <Label htmlFor="name">Nom de l'établissement</Label>
              <Input
                id="name"
                type="text"
                className="w-full"
                defaultValue="Mon Restaurant"
              />
            </div>
            <div className="grid gap-3">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                type="text"
                className="w-full"
                defaultValue="Le meilleur restaurant de la ville."
              />
            </div>
             <div className="grid gap-3">
              <Label htmlFor="logo">Logo</Label>
              <Input id="logo" type="file" className="w-full" />
            </div>
            <Button type="submit">Enregistrer les modifications</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
