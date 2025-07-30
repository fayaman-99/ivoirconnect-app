
"use client";

import Link from "next/link";
import { useState, useEffect, useRef, useTransition } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ShoppingBasket, Sparkles, ClipboardList, Bot, MessageCircle } from "lucide-react";
import { Logo } from "@/components/icons/logo";
import { createRegistrationRequest, type State } from './actions';
import { useToast } from "@/components/ui/use-toast";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? 'Envoi en cours...' : 'Envoyer ma demande'}
    </Button>
  );
}

function RegistrationForm() {
  const [state, setState] = useState<State>({ message: null, errors: {}, success: false });
  const formRef = useRef<HTMLFormElement>(null);
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (formData: FormData) => {
    startTransition(async () => {
      const result = await createRegistrationRequest(state, formData);
      setState(result);
    });
  };

  useEffect(() => {
    if (state.message) {
      if (state.success) {
        toast({
          title: "Succès !",
          description: state.message,
        });
        formRef.current?.reset();
      } else {
        toast({
          title: "Erreur",
          description: state.message,
          variant: "destructive",
        });
      }
    }
  }, [state, toast]);
  
  return (
     <form ref={formRef} action={handleSubmit} className="space-y-4">
      <div className="grid gap-2">
        <Label htmlFor="name">Nom complet</Label>
        <Input id="name" name="name" placeholder="John Doe" required />
        {state.errors?.name && <p className="text-sm font-medium text-destructive">{state.errors.name[0]}</p>}
      </div>
       <div className="grid gap-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" placeholder="m@example.com" required />
        {state.errors?.email && <p className="text-sm font-medium text-destructive">{state.errors.email[0]}</p>}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="phone">Numéro de téléphone</Label>
        <Input id="phone" name="phone" type="tel" placeholder="0701020304" required />
         {state.errors?.phone && <p className="text-sm font-medium text-destructive">{state.errors.phone[0]}</p>}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="businessType">Type de commerce</Label>
        <Input id="businessType" name="businessType" placeholder="Ex: Restaurant, Maquis, Boutique..." required />
        {state.errors?.businessType && <p className="text-sm font-medium text-destructive">{state.errors.businessType[0]}</p>}
      </div>
      <SubmitButton />
    </form>
  )
}

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      <header className="px-4 lg:px-6 h-16 flex items-center bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <Link href="/" className="flex items-center justify-center" prefetch={false}>
          <Logo className="h-8 w-auto" />
          <span className="sr-only">IvoirConnecT</span>
        </Link>
        <nav className="ml-auto flex gap-4 sm:gap-6">
          <Button variant="ghost" asChild>
            <Link href="/login" prefetch={false}>
              Connexion
            </Link>
          </Button>
        </nav>
      </header>
      <main className="flex-1">
        <section className="w-full py-12 md:py-24 lg:py-32 xl:py-48 bg-card">
          <div className="container px-4 md:px-6">
            <div className="grid gap-6 lg:grid-cols-[1fr_400px] lg:gap-12 xl:grid-cols-[1fr_600px]">
              <div className="flex flex-col justify-center space-y-4">
                <div className="space-y-2">
                  <h1 className="text-3xl font-bold tracking-tighter sm:text-5xl xl:text-6xl/none text-primary">
                    <span className="text-accent">I</span>voir<span className="text-accent">C</span>onnec<span className="text-accent">T</span> : votre activité en ligne en 5 minutes.
                  </h1>
                  <p className="max-w-[600px] text-muted-foreground md:text-xl">
                    La plateforme tout-en-un pour les commerces, restaurants et boutiques de Côte d'Ivoire. Créez votre page, gérez vos produits et recevez des commandes en quelques clics.
                  </p>
                </div>
                <div className="flex flex-col gap-2 min-[400px]:flex-row">
                   <Button asChild size="lg">
                    <Link href="#contact">
                      Devenir partenaire
                    </Link>
                  </Button>
                </div>
              </div>
              <img
                src="https://placehold.co/600x400.png"
                width="600"
                height="400"
                alt="Hero"
                data-ai-hint="ivorian market food"
                className="mx-auto aspect-video overflow-hidden rounded-xl object-cover sm:w-full lg:order-last"
              />
            </div>
          </div>
        </section>
        <section className="w-full py-12 md:py-24 lg:py-32">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <div className="inline-block rounded-lg bg-secondary px-3 py-1 text-sm">Fonctionnalités Clés</div>
                <h2 className="text-3xl font-bold tracking-tighter sm:text-5xl text-primary">Conçu pour votre succès</h2>
                <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                  Tout ce dont vous avez besoin pour gérer votre présence en ligne et développer votre activité.
                </p>
              </div>
            </div>
            <div className="mx-auto grid max-w-5xl items-start gap-8 sm:grid-cols-2 md:gap-12 lg:grid-cols-3 lg:max-w-none mt-12">
              <Card className="h-full">
                <CardHeader>
                  <ShoppingBasket className="h-8 w-8 text-accent" />
                  <CardTitle>Gestion des Produits</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">Configurez facilement vos articles, plats ou produits avec des catégories, descriptions, prix et images.</p>
                </CardContent>
              </Card>
              <Card className="h-full">
                <CardHeader>
                  <ClipboardList className="h-8 w-8 text-accent" />
                  <CardTitle>Suivi des Commandes</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">Un tableau de bord simple et intuitif pour suivre toutes vos commandes en temps réel.</p>
                </CardContent>
              </Card>
               <Card className="h-full">
                <CardHeader>
                  <Bot className="h-8 w-8 text-accent" />
                  <CardTitle>Chatbot Intelligent</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">Offrez un support client instantané et répondez aux questions fréquentes de vos clients 24/7 grâce à un assistant virtuel.</p>
                </CardContent>
              </Card>
              <Card className="h-full">
                <CardHeader>
                  <MessageCircle className="h-8 w-8 text-accent" />
                  <CardTitle>Intégration WhatsApp</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">Communiquez directement avec vos clients via l'application de messagerie la plus populaire pour un service personnalisé.</p>
                </CardContent>
              </Card>
              <Card className="h-full">
                <CardHeader>
                  <Sparkles className="h-8 w-8 text-accent" />
                  <CardTitle>Descriptions par IA</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">Gagnez du temps et captivez vos clients avec des descriptions de produits générées par intelligence artificielle.</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
        
        <section id="contact" className="w-full py-12 md:py-24 lg:py-32 bg-muted/40">
            <div className="container grid items-center justify-center gap-4 px-4 text-center md:px-6">
                <div className="space-y-3">
                <h2 className="text-3xl font-bold tracking-tighter md:text-4xl/tight text-primary">
                    Prêt à lancer votre commerce en ligne ?
                </h2>
                <p className="mx-auto max-w-[600px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                    Laissez-nous vos informations et nous vous contacterons pour mettre en place votre compte.
                </p>
                </div>
                <div className="mx-auto w-full max-w-sm">
                   <Card>
                        <CardHeader>
                           <CardTitle className="text-2xl">Demande d'inscription</CardTitle>
                           <CardDescription>Remplissez ce formulaire pour être contacté par notre équipe.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <RegistrationForm />
                        </CardContent>
                   </Card>
                </div>
            </div>
        </section>

      </main>
      <footer className="flex flex-col gap-2 sm:flex-row py-6 w-full shrink-0 items-center px-4 md:px-6 border-t bg-card">
        <p className="text-xs text-muted-foreground">&copy; 2024 IvoirConnecT. Tous droits réservés.</p>
        <nav className="sm:ml-auto flex gap-4 sm:gap-6">
          <Link href="#" className="text-xs hover:underline underline-offset-4" prefetch={false}>
            Conditions d'utilisation
          </Link>
          <Link href="#" className="text-xs hover:underline underline-offset-4" prefetch={false}>
            Politique de confidentialité
          </Link>
        </nav>
      </footer>
    </div>
  );
}
