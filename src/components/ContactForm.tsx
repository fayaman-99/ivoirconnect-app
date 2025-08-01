
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle } from "lucide-react";
import { ContactFormData, submitContactFormAction } from "@/lib/actions";

export function ContactForm() {
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("submitting");
    setError(null);

    const formData = new FormData(event.currentTarget);
    const data: ContactFormData = {
        name: formData.get('name') as string,
        email: formData.get('email') as string,
        phone: formData.get('phone') as string,
        commerceName: formData.get('commerceName') as string,
        commerceType: formData.get('commerceType') as string,
        message: formData.get('message') as string | undefined,
    };
    
    const result = await submitContactFormAction(data);

    if (result.success) {
        setStatus("success");
    } else {
        setStatus("error");
        setError(result.error || "Une erreur inconnue est survenue.");
    }
  };

  if (status === "success") {
    return (
        <div className="text-center p-8 bg-background/20 rounded-lg">
            <CheckCircle className="h-12 w-12 mx-auto text-green-400" />
            <h3 className="text-2xl font-bold mt-4">Demande envoyée !</h3>
            <p className="text-accent-foreground/80 mt-2">
                Merci pour votre intérêt. Notre équipe vous contactera très bientôt.
            </p>
        </div>
    );
  }

  return (
    <Card className="bg-background text-foreground border-none shadow-xl">
        <CardContent className="p-8">
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div className="grid gap-2 text-left">
                    <Label htmlFor="contact-name">Votre nom</Label>
                    <Input id="contact-name" name="name" placeholder="Ex: Jean Dupont" required disabled={status === 'submitting'} />
                </div>
                <div className="grid gap-2 text-left">
                    <Label htmlFor="contact-email">Votre email</Label>
                    <Input id="contact-email" name="email" type="email" placeholder="Ex: jean.dupont@email.com" required disabled={status === 'submitting'} />
                </div>
                <div className="grid gap-2 text-left">
                    <Label htmlFor="contact-phone">Numéro de téléphone</Label>
                    <Input id="contact-phone" name="phone" type="tel" placeholder="Ex: 07 XX XX XX XX" required disabled={status === 'submitting'} />
                </div>
                 <div className="grid gap-2 text-left">
                    <Label htmlFor="contact-commerce-name">Nom du commerce</Label>
                    <Input id="contact-commerce-name" name="commerceName" placeholder="Ex: Le bon Goût" required disabled={status === 'submitting'} />
                </div>
                <div className="sm:col-span-2 grid gap-2 text-left">
                    <Label htmlFor="contact-commerce-type">Type de commerce</Label>
                     <Select name="commerceType" required disabled={status === 'submitting'}>
                        <SelectTrigger id="contact-commerce-type">
                            <SelectValue placeholder="Sélectionnez une option" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="restauration">Restauration (Restaurant, Maquis, Fast-food)</SelectItem>
                            <SelectItem value="supermarche">Grande surface / Supermarché</SelectItem>
                            <SelectItem value="boutique">Boutique / Magasin</SelectItem>
                            <SelectItem value="autre">Autre</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="sm:col-span-2 grid gap-2 text-left">
                    <Label htmlFor="contact-message">Un message ? (Optionnel)</Label>
                    <Textarea id="contact-message" name="message" placeholder="Parlez-nous de vos besoins spécifiques..." disabled={status === 'submitting'} />
                </div>
                 <div className="sm:col-span-2">
                     <Button type="submit" size="lg" className="w-full bg-primary text-primary-foreground hover:bg-primary/90" disabled={status === 'submitting'}>
                         {status === 'submitting' ? "Envoi en cours..." : "Envoyer ma demande"}
                    </Button>
                     {status === 'error' && <p className="text-sm font-semibold text-center mt-2 text-red-200">{error}</p>}
                </div>
            </form>
        </CardContent>
    </Card>
  );
}
