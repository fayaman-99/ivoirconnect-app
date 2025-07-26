
"use client";

import { useState, useEffect, FormEvent, ChangeEvent } from "react";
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
import { auth, db, storage } from "@/lib/firebase";
import { doc, setDoc, onSnapshot } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { onAuthStateChanged, User } from "firebase/auth";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";


type EstablishmentData = {
    name: string;
    description: string;
    slug: string;
    openingHours: string;
    logo: string;
};

const initialFormData: EstablishmentData = {
    name: '',
    description: '',
    slug: '',
    openingHours: '',
    logo: '',
};

export default function DashboardSettingsPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [formData, setFormData] = useState<EstablishmentData>(initialFormData);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser(user);
        const establishmentRef = doc(db, "establishments", user.uid);
        const unsubscribeSnapshot = onSnapshot(establishmentRef, (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data() as EstablishmentData;
            setFormData(data);
            if (data.logo) {
                setLogoPreview(data.logo);
            }
          } else {
             const defaultData = { name: user.displayName || 'Mon Établissement', description: '', slug: '', openingHours: '', logo: '' };
             setFormData(defaultData);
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
        setFormData(initialFormData);
        setIsLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, [toast]);
  
  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { name, value } = e.target;
      setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleLogoChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
        const file = e.target.files[0];
        setLogoFile(file);
        const previewUrl = URL.createObjectURL(file);
        setLogoPreview(previewUrl);
    }
  }

  const handleSaveChanges = async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!currentUser) return;
      
      setIsSaving(true);
      
      try {
        let logoUrl = formData.logo;

        if (logoFile) {
             const logoRef = ref(storage, `logos/${currentUser.uid}/${logoFile.name}`);
             await uploadBytes(logoRef, logoFile);
             logoUrl = await getDownloadURL(logoRef);
        }

        const dataToSave: EstablishmentData = { 
          name: formData.name,
          description: formData.description,
          openingHours: formData.openingHours,
          slug: formData.slug || formData.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
          logo: logoUrl,
        };

        const establishmentRef = doc(db, "establishments", currentUser.uid);
        await setDoc(establishmentRef, dataToSave, { merge: true });
        
        // Update local state after successful save
        setFormData(dataToSave); 
        setLogoFile(null); // Reset the file input
        if (logoUrl) {
            // No need to setLogoPreview here as it will be handled by onSnapshot or re-render with formData
        }
        
        toast({
            title: "Modifications enregistrées",
            description: "Les informations de votre établissement ont été mises à jour."
        });
      } catch (error: any) {
          console.error("Error updating document:", error)
          toast({
              variant: "destructive",
              title: "Erreur d'enregistrement",
              description: error.message || "Impossible d'enregistrer les modifications. Vérifiez les règles de sécurité de Firebase Storage."
          });
      } finally {
        setIsSaving(false);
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

  if (!currentUser) {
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
            {formData.slug && (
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
                              value={`${window.location.origin}/menu/${formData.slug}`}
                              className="bg-background"
                          />
                          <Button variant="secondary" asChild>
                          <Link href={`/menu/${formData.slug}`} target="_blank">
                              <Eye className="mr-2 h-4 w-4" />
                              Voir la page
                          </Link>
                          </Button>
                      </div>
                  </CardContent>
              </Card>
            )}

            <div className="grid gap-3">
                <Label htmlFor="logo-upload">Logo de l'établissement</Label>
                <div className="flex items-center gap-4">
                    {logoPreview && (
                        <img
                            src={logoPreview}
                            alt="Aperçu du logo"
                            className="h-20 w-20 rounded-lg object-cover"
                        />
                    )}
                    <Input
                        id="logo-upload"
                        name="logo-upload"
                        type="file"
                        className="w-full"
                        accept="image/*"
                        onChange={handleLogoChange}
                    />
                </div>
            </div>

            <div className="grid gap-3">
                <Label htmlFor="name">Nom de l'établissement</Label>
                <Input
                id="name"
                name="name"
                type="text"
                className="w-full"
                value={formData.name}
                onChange={handleInputChange}
                />
            </div>
            <div className="grid gap-3">
                <Label htmlFor="description">Description</Label>
                <Textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                className="min-h-32"
                />
            </div>
            <div className="grid gap-3">
                <Label htmlFor="openingHours">Horaires d'ouverture</Label>
                <Textarea
                id="openingHours"
                name="openingHours"
                value={formData.openingHours}
                onChange={handleInputChange}
                className="min-h-24"
                />
            </div>
        </CardContent>
        <CardFooter className="border-t px-6 py-4">
            <Button type="submit" disabled={isSaving}>{isSaving ? 'Enregistrement...' : 'Enregistrer les modifications'}</Button>
        </CardFooter>
    </Card>
    </form>
  );
}
