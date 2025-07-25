import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Eye } from "lucide-react";

export default function DashboardSettingsPage() {
  const establishmentSlug = "demo"; // This would be dynamically loaded in a real app

  return (
    <Card>
      <CardHeader>
        <CardTitle>Paramètres de l'établissement</CardTitle>
        <CardDescription>
          Mettez à jour les informations de votre page publique et gérez l'accès à votre menu.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="grid gap-6">
          <Card className="bg-muted/40">
            <CardHeader>
                <CardTitle className="text-lg">Votre Page Menu</CardTitle>
                 <CardDescription>
                    Ceci est le lien unique que vous pouvez partager avec vos clients.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex items-center gap-2">
                    <Input
                        id="menu-url"
                        readOnly
                        value={`IvoirConnecT/menu/${establishmentSlug}`}
                        className="bg-background"
                    />
                    <Button variant="secondary" asChild>
                       <Link href={`/menu/${establishmentSlug}`} target="_blank">
                        <Eye className="mr-2 h-4 w-4" />
                        Voir la page
                       </Link>
                    </Button>
                </div>
            </CardContent>
          </Card>

          <div className="grid gap-3">
            <Label htmlFor="name">Nom de l'établissement</Label>
            <Input
              id="name"
              type="text"
              className="w-full"
              defaultValue="Chez Fatou"
            />
          </div>
          <div className="grid gap-3">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              defaultValue="Le meilleur de la cuisine ivoirienne, servi avec amour. Venez déguster nos spécialités dans une ambiance chaleureuse et conviviale."
              className="min-h-32"
            />
          </div>
          <div className="grid gap-3">
            <Label>Logo</Label>
            <Input id="logo" type="file" />
          </div>
          <div className="grid gap-3">
            <Label>Horaires d'ouverture</Label>
            <Textarea
              id="hours"
              defaultValue="Lundi - Vendredi: 9h - 22h\nSamedi: 10h - 23h\nDimanche: Fermé"
              className="min-h-24"
            />
          </div>
        </form>
      </CardContent>
      <CardFooter className="border-t px-6 py-4">
        <Button>Enregistrer les modifications</Button>
      </CardFooter>
    </Card>
  );
}
