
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
import { Eye } from "lucide-react";
import { auth, db } from "@/lib/firebase";
import { doc, setDoc, onSnapshot } from "firebase/firestore";
import { onAuthStateChanged, User } from "firebase/auth";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { uploadFile } from "@/app/actions";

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
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser(user);
        const establishmentRef = doc(db, "establishments", user.uid);
        const unsubscribeSnapshot = onSnapshot(establishmentRef, (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data() as Establishment;
            setEstablishment(data);
          } else {
             setEstablishment({ name: 'Mon Établissement', description: 'Le meilleur de la cuisine ivoirienne.', slug: '', openingHours: 'Lundi - Samedi: 9h - 22h', logo: '' });
          }
          setIsLoading(false);
        }, (error) => {
            console.error("Error fetching establishment data:", error);
            toast({
                variant: "destructive",
                title: "Erreur de chargement",
                description: "Impossible de charger les données de l'établissement."
            });
            setIsLoading(false);
        });
        return () => unsubscribeSnapshot();
      } else {
        setCurrentUser(null);
        setEstablishment(null);
        setIsLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, [toast]);

  const handleSaveChanges = async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!currentUser || !establishment) return;

      setIsUploading(true);
      const form = e.currentTarget;
      const formData = new FormData(form);
      let logoUrl = establishment?.logo || "";

      const fileInput = form.elements.namedItem("logo") as HTMLInputElement;
      const file = fileInput.files?.[0];

      if (file) {
        try {
            const fileData = new FormData();
            fileData.append("file", file);
            fileData.append("path", `establishments/${currentUser.uid}/logo/${file.name}`);
            const result = await uploadFile(fileData);
            if(result.success && result.url) {
                logoUrl = result.url;
            } else {
                 throw new Error(result.error || "Upload failed");
            }
        } catch (error: any) {
            console.error("Error uploading logo:", error);
            toast({
                variant: "destructive",
                title: "Erreur de chargement du logo",
                description: error.message || "Impossible de téléverser le logo."
            });
            setIsUploading(false);
            return;
        }
      }
      
      const establishmentName = formData.get("name") as string;
      const slug = establishment.slug || establishmentName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

      const updatedData = {
          ...establishment,
          name: establishmentName,
          slug: slug,
          description: formData.get("description") as string,
          openingHours: formData.get("hours") as string,
          logo: logoUrl,
      };

      const establishmentRef = doc(db, "establishments", currentUser.uid);
      try {
          await setDoc(establishmentRef, updatedData, { merge: true });
          setLogoFile(null); 
          toast({
              title: "Modifications enregistrées",
              description: "Les informations de votre établissement ont été mises à jour."
          });
      } catch (error) {
          console.error("Error updating document:", error)
          toast({
              variant: "destructive",
              title: "Erreur",
              description: "Impossible d'enregistrer les modifications."
          });
      } finally {
        setIsUploading(false);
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
                  <p>Veuillez vous connecter pour gérer les paramètres de votre établissement.</p>
              </CardContent>
          </Card>
      )
  }

  return (
    <form onSubmit={handleSaveChanges}>
    <Card>
        <CardHeader>
            <CardTitle>Paramètres de l'établissement</CardTitle>
            <CardDescription>
            Mettez à jour les informations de votre page publique et gérez l'accès à votre menu.
            </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
            {establishment.slug && (
              <Card className="bg-muted/40">
                  <CardHeader>
                      <CardTitle className="text-lg">Votre Page Menu / Bon de commande</CardTitle>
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
            )}

            <div className="grid gap-3">
                <Label htmlFor="name">Nom de l'établissement</Label>
                <Input
                id="name"
                name="name"
                type="text"
                className="w-full"
                defaultValue={establishment.name}
                key={establishment.name}
                />
            </div>
            <div className="grid gap-3">
                <Label htmlFor="description">Description</Label>
                <Textarea
                id="description"
                name="description"
                defaultValue={establishment.description}
                key={establishment.description}
                className="min-h-32"
                />
            </div>
            <div className="grid gap-3">
                <Label htmlFor="logo">Logo</Label>
                 {establishment.logo && !logoFile && (
                    <div className="mb-4">
                        <Image src={establishment.logo} alt="Logo actuel" width={80} height={80} className="rounded-md object-cover" />
                    </div>
                 )}
                 {logoFile && (
                    <div className="mb-4">
                        <Image src={URL.createObjectURL(logoFile)} alt="Aperçu du nouveau logo" width={80} height={80} className="rounded-md object-cover" />
                    </div>
                 )}
                <Input id="logo" name="logo" type="file" onChange={(e) => setLogoFile(e.target.files ? e.target.files[0] : null)} accept="image/*" />
                <p className="text-sm text-muted-foreground">Chargez le logo de votre établissement.</p>
            </div>
            <div className="grid gap-3">
                <Label htmlFor="hours">Horaires d'ouverture</Label>
                <Textarea
                id="hours"
                name="hours"
                defaultValue={establishment.openingHours}
                key={establishment.openingHours}
                className="min-h-24"
                />
            </div>
        </CardContent>
        <CardFooter className="border-t px-6 py-4">
            <Button type="submit" disabled={isUploading}>{isUploading ? 'Enregistrement...' : 'Enregistrer les modifications'}</Button>
        </CardFooter>
    </Card>
    </form>
  );
}
