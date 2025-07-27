
"use client";

import { useState, useEffect, ChangeEvent } from "react";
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
import { auth, db, storage } from "@/lib/firebase";
import { doc, setDoc, onSnapshot } from "firebase/firestore";
import { onAuthStateChanged, User } from "firebase/auth";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

type EstablishmentData = {
    name: string;
    description: string;
    slug: string;
    openingHours: string;
    logoUrl: string;
};

const initialFormData: EstablishmentData = {
    name: '',
    description: '',
    slug: '',
    openingHours: '',
    logoUrl: '',
};

type SavingStep = "idle" | "uploading" | "updating" | "success" | "error";

export default function DashboardSettingsPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [formData, setFormData] = useState<EstablishmentData>(initialFormData);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [savingStep, setSavingStep] = useState<SavingStep>("idle");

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
            setLogoPreview(data.logoUrl || null);
          } else {
             const defaultData: EstablishmentData = { name: user.displayName || 'Mon Établissement', description: '', slug: '', openingHours: '', logoUrl: ''};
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

  const handleLogoFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
    }
  };

  const handleSaveChanges = async () => {
    if (!currentUser) {
      toast({ variant: "destructive", title: "Erreur", description: "Utilisateur non trouvé." });
      return;
    }
    
    setIsSaving(true);
    setSavingStep("idle");

    try {
      let dataToSave: EstablishmentData = { ...formData };

      if (logoFile) {
        setSavingStep("uploading");
        const safeFileName = logoFile.name.replace(/[^a-zA-Z0-9.]/g, '_');
        const storageRef = ref(storage, `logos/${currentUser.uid}/${Date.now()}_${safeFileName}`);
        const snapshot = await uploadBytes(storageRef, logoFile);
        const logoUrlToSave = await getDownloadURL(snapshot.ref);
        dataToSave.logoUrl = logoUrlToSave;
      }
      
      if (formData.name) {
        dataToSave.slug = formData.slug || formData.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      }

      setSavingStep("updating");
      const establishmentRef = doc(db, "establishments", currentUser.uid);
      await setDoc(establishmentRef, dataToSave, { merge: true });
      
      setFormData(dataToSave); 
      setLogoFile(null);
      setSavingStep("success");
      
      toast({
          title: "Modifications enregistrées",
          description: "Les informations de votre établissement ont été mises à jour."
      });

    } catch (error: any) {
      console.error("Error during save process:", error);
      setSavingStep("error");
      
      let description = "Une erreur inconnue est survenue.";
      if (error.code) {
        description = `Erreur (${error.code}): ${error.message}`;
      } else if (error.message) {
        description = error.message;
      }
      
      toast({
          variant: "destructive",
          title: "Échec de l'enregistrement",
          description: description,
      });

    } finally {
      setIsSaving(false);
      setSavingStep("idle");
    }
  };
  
  const getButtonText = () => {
    if (!isSaving) return 'Enregistrer les modifications';
    switch (savingStep) {
        case 'uploading': return 'Téléversement du logo...';
        case 'updating': return 'Mise à jour...';
        default: return 'Enregistrement...';
    }
  }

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
    <div className="space-y-6">
      <Card>
          <CardHeader>
              <CardTitle>Logo de l'établissement</CardTitle>
              <CardDescription>Téléversez le logo de votre marque. Recommandé : format carré (1:1).</CardDescription>
          </CardHeader>
          <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                  <div className="flex flex-col gap-2">
                      <Label htmlFor="logo-upload">Fichier du logo</Label>
                      <Input id="logo-upload" type="file" accept="image/*" onChange={handleLogoFileChange} />
                      <p className="text-xs text-muted-foreground">PNG, JPG, GIF jusqu'à 5MB.</p>
                  </div>
                  <div className="flex justify-center items-center bg-muted rounded-md h-40">
                      {logoPreview ? (
                          <Image src={logoPreview} alt="Aperçu du logo" width={120} height={120} className="object-contain rounded-md" />
                      ) : (
                          <div className="text-center text-muted-foreground">
                              <Upload className="mx-auto h-8 w-8" />
                              <p>Aperçu du logo</p>
                          </div>
                      )}
                  </div>
              </div>
          </CardContent>
      </Card>

      <Card>
          <CardHeader>
              <CardTitle>Informations générales</CardTitle>
              <CardDescription>
              Mettez à jour les informations de votre page publique et gérez l'accès à votre menu.
              </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6">
              {formData.slug && (
                <div className="bg-muted/40 p-4 rounded-md">
                    <Label className="text-sm font-medium">Votre Page Menu / Bon de commande</Label>
                    <p className="text-sm text-muted-foreground mb-2">
                        Ceci est le lien unique que vous pouvez partager avec vos clients.
                    </p>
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
                            Voir
                        </Link>
                        </Button>
                    </div>
                </div>
              )}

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
              <Button onClick={handleSaveChanges} disabled={isSaving}>
                {getButtonText()}
              </Button>
          </CardFooter>
      </Card>
    </div>
  );
}

    