
"use client";

import { useState, useEffect, FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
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
import { Eye, Upload } from "lucide-react";
import { auth, db } from "@/lib/firebase";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { onAuthStateChanged, User } from "firebase/auth";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

type Establishment = {
    name: string;
    description: string;
    slug: string;
    openingHours: string;
    logo?: string;
};

export default function DashboardSettingsPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [establishment, setEstablishment] = useState<Establishment | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        try {
            const establishmentRef = doc(db, "establishments", user.uid);
            const establishmentSnap = await getDoc(establishmentRef);
            if (establishmentSnap.exists()) {
              const data = establishmentSnap.data();
              setEstablishment({
                name: data.name || "",
                description: data.description || "Le meilleur de la cuisine ivoirienne, servi avec amour. Venez déguster nos spécialités dans une ambiance chaleureuse et conviviale.",
                slug: data.slug || "",
                openingHours: data.openingHours || "Lundi - Vendredi: 9h - 22h\nSamedi: 10h - 23h\nDimanche: Fermé",
                logo: data.logo || "",
              });
            } else {
                 setEstablishment({ name: '', description: '', slug: '', openingHours: '' });
            }
        } catch (error) {
            console.error("Error fetching establishment data:", error);
            toast({
                variant: "destructive",
                title: "Erreur de chargement",
                description: "Impossible de charger les données de l'établissement. Vérifiez vos règles de sécurité Firestore."
            });
            setEstablishment(null);
        }
      } else {
        setCurrentUser(null);
        setEstablishment(null);
      }
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, [toast]);

  const handleSaveChanges = async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!currentUser || !establishment) return;

      const formData = new FormData(e.currentTarget);
      let logoUrl = establishment.logo || "";

      if (logoFile) {
        try {
            const storage = getStorage();
            const storageRef = ref(storage, `establishments/${currentUser.uid}/logo/${logoFile.name}`);
            await uploadBytes(storageRef, logoFile);
            logoUrl = await getDownloadURL(storageRef);
        } catch (error) {
            console.error("Error uploading logo:", error);
            toast({
                variant: "destructive",
                title: "Erreur de chargement du logo",
                description: "Impossible de téléverser le logo. Vérifiez vos règles de sécurité Storage."
            });
            return; // Stop the save process if logo upload fails
        }
      }

      const updatedData = {
          name: formData.get("name") as string,
          description: formData.get("description") as string,
          openingHours: formData.get("hours") as string,
          logo: logoUrl,
      };

      const establishmentRef = doc(db, "establishments", currentUser.uid);
      try {
          await updateDoc(establishmentRef, updatedData);
          setEstablishment(prev => prev ? { ...prev, ...updatedData } : null);
          setLogoFile(null); // Reset file input state
          toast({
              title: "Modifications enregistrées",
              description: "Les informations de votre établissement ont été mises à jour."
          });
      } catch (error) {
          toast({
              variant: "destructive",
              title: "Erreur",
              description: "Impossible d'enregistrer les modifications."
          });
      }
  };
  
  if (isLoading) {
      return (
          <Card>
              <CardHeader>
                  <Skeleton className="h-8 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
              </CardHeader>
              <CardContent className="grid gap-6">
                  <Skeleton className="h-24 w-full" />
                  <div className="grid gap-3">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-10 w-full" />
                  </div>
                  <div className="grid gap-3">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-32 w-full" />
                  </div>
              </CardContent>
              <CardFooter className="border-t px-6 py-4">
                  <Skeleton className="h-10 w-32" />
              </CardFooter>
          </Card>
      )
  }

  if (!currentUser || !establishment) {
      return (
          <Card>
              <CardHeader>
                  <CardTitle>Paramètres</CardTitle>
              </CardHeader>
              <CardContent>
                  <p>Veuillez vous connecter pour gérer les paramètres de votre établissement. Si le problème persiste, vérifiez vos règles de sécurité Firestore.</p>
              </CardContent>
          </Card>
      )
  }


  return (
    <Card>
      <form onSubmit={handleSaveChanges}>
        <CardHeader>
            <CardTitle>Paramètres de l'établissement</CardTitle>
            <CardDescription>
            Mettez à jour les informations de votre page publique et gérez l'accès à votre menu.
            </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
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
                            value={`${window.location.origin}/menu/${establishment.slug}`}
                            className="bg-background"
                        />
                        <Button variant="secondary" asChild>
                        <Link href={`/menu/${establishment.slug}`} target="_blank">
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
                name="name"
                type="text"
                className="w-full"
                defaultValue={establishment.name}
                />
            </div>
            <div className="grid gap-3">
                <Label htmlFor="description">Description</Label>
                <Textarea
                id="description"
                name="description"
                defaultValue={establishment.description}
                className="min-h-32"
                />
            </div>
            <div className="grid gap-3">
                <Label htmlFor="logo">Logo</Label>
                 {establishment.logo && !logoFile && (
                    <div className="mb-4">
                        <Image src={establishment.logo} alt="Logo actuel" width={80} height={80} className="rounded-md" />
                    </div>
                 )}
                 {logoFile && (
                    <div className="mb-4">
                        <Image src={URL.createObjectURL(logoFile)} alt="Aperçu du nouveau logo" width={80} height={80} className="rounded-md" />
                    </div>
                 )}
                <Input id="logo" type="file" onChange={(e) => setLogoFile(e.target.files ? e.target.files[0] : null)} accept="image/*" />
                <p className="text-sm text-muted-foreground">Chargez le logo de votre établissement.</p>
            </div>
            <div className="grid gap-3">
                <Label htmlFor="hours">Horaires d'ouverture</Label>
                <Textarea
                id="hours"
                name="hours"
                defaultValue={establishment.openingHours}
                className="min-h-24"
                />
            </div>
        </CardContent>
        <CardFooter className="border-t px-6 py-4">
            <Button type="submit">Enregistrer les modifications</Button>
        </CardFooter>
      </form>
    </Card>
  );
}
