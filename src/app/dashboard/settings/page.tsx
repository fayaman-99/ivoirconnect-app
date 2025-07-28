
"use client";

import { useState, useEffect, ChangeEvent, FormEvent } from "react";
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
import { Eye, Upload, KeyRound, Building } from "lucide-react";
import { auth, db } from "@/lib/firebase";
import { doc, onSnapshot } from "firebase/firestore";
import { onAuthStateChanged, User } from "firebase/auth";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { saveEstablishmentSettings } from "@/lib/database";
import type { Category } from "../products/types";
import { Separator } from "@/components/ui/separator";


type EstablishmentData = {
    name: string;
    description: string;
    slug: string;
    openingHours: string;
    logoUrl: string;
    whatsappNumber?: string;
    categories: Category[];
    cinetpayApiKey?: string;
    cinetpaySiteId?: string;
};

const initialFormData: EstablishmentData = {
    name: '',
    description: '',
    slug: '',
    openingHours: '',
    logoUrl: '',
    whatsappNumber: '',
    categories: [],
    cinetpayApiKey: '',
    cinetpaySiteId: '',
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
            setFormData({
                categories: [], // default empty array
                ...data,
            });
            setLogoPreview(data.logoUrl || null);
          } else {
             const defaultData: EstablishmentData = { name: user.displayName || 'Mon Établissement', description: '', slug: '', openingHours: '', whatsappNumber: '', logoUrl: '', categories: [], cinetpayApiKey: '', cinetpaySiteId: ''};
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

  const handleSaveChanges = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!currentUser) {
      toast({ variant: "destructive", title: "Erreur", description: "Utilisateur non trouvé." });
      return;
    }
    
    setIsSaving(true);
    try {
      await saveEstablishmentSettings(currentUser.uid, formData, logoFile);
      setLogoFile(null);
      toast({
          title: "Modifications enregistrées",
          description: "Les informations de votre établissement ont été mises à jour."
      });
    } catch (error: any) {
      console.error("Error during save process:", error);
      toast({
          variant: "destructive",
          title: "Échec de l'enregistrement",
          description: error.message || "Une erreur inconnue est survenue.",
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
    <form onSubmit={handleSaveChanges} className="space-y-6">
      <Card>
          <CardHeader>
              <CardTitle>Logo de l'établissement</CardTitle>
              <CardDescription>Téléversez le logo de votre marque. Recommandé : format carré (1:1).</CardDescription>
          </CardHeader>
          <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                  <div className="flex flex-col gap-2">
                      <Label htmlFor="logo-upload">Fichier du logo</Label>
                      <Input id="logo-upload" type="file" accept="image/*" onChange={handleLogoFileChange} disabled={isSaving} />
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
                            value={`${typeof window !== 'undefined' ? window.location.origin : ''}/menu/${formData.slug}`}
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="grid gap-3">
                    <Label htmlFor="name">Nom de l'établissement</Label>
                    <Input
                    id="name"
                    name="name"
                    type="text"
                    className="w-full"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    disabled={isSaving}
                    />
                </div>
                <div className="grid gap-3">
                    <Label htmlFor="whatsappNumber">Numéro WhatsApp</Label>
                    <Input
                    id="whatsappNumber"
                    name="whatsappNumber"
                    type="tel"
                    className="w-full"
                    value={formData.whatsappNumber || ''}
                    onChange={handleInputChange}
                    placeholder="Ex: 0701020304"
                    disabled={isSaving}
                    />
                </div>
              </div>
              <div className="grid gap-3">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  className="min-h-32"
                  disabled={isSaving}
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
                  disabled={isSaving}
                  />
              </div>
          </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
            <CardTitle>Intégration de Paiement</CardTitle>
            <CardDescription>Connectez votre compte CinetPay pour accepter les paiements en ligne (Mobile Money, Carte bancaire).</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
            <div className="grid md:grid-cols-2 gap-6">
                <div className="grid gap-3">
                    <Label htmlFor="cinetpaySiteId">CinetPay - Site ID</Label>
                    <div className="relative">
                        <Building className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input 
                            id="cinetpaySiteId" 
                            name="cinetpaySiteId"
                            value={formData.cinetpaySiteId || ''}
                            onChange={handleInputChange}
                            placeholder="Votre Site ID"
                            className="pl-8" 
                            disabled={isSaving}
                        />
                    </div>
                </div>
                 <div className="grid gap-3">
                    <Label htmlFor="cinetpayApiKey">CinetPay - Clé API (API Key)</Label>
                     <div className="relative">
                        <KeyRound className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input 
                            id="cinetpayApiKey"
                            name="cinetpayApiKey"
                            type="password"
                            value={formData.cinetpayApiKey || ''}
                            onChange={handleInputChange}
                            placeholder="Votre clé API secrète"
                            className="pl-8"
                            disabled={isSaving}
                        />
                    </div>
                </div>
            </div>
            <p className="text-xs text-muted-foreground">
                Vous pouvez trouver ces informations sur votre tableau de bord CinetPay. Votre clé API est secrète et ne sera jamais affichée publiquement.
            </p>
        </CardContent>
      </Card>

      <Card>
          <CardFooter className="border-t px-6 py-4">
              <Button type="submit" disabled={isSaving}>
                {isSaving ? 'Enregistrement...' : 'Enregistrer les modifications'}
              </Button>
          </CardFooter>
      </Card>
    </form>
  );
}
