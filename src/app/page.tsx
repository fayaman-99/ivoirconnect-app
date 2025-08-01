
import { Button } from "@/components/ui/button";
import { ArrowRight, ShoppingCart, Settings, ClipboardList } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-white">
      <header className="px-4 lg:px-6 h-14 flex items-center shadow-sm">
        <Link href="#" className="flex items-center justify-center" prefetch={false}>
          <h1 className="text-2xl font-bold">
            <span className="text-primary">Ivoir</span><span className="text-accent">ConnecT</span>
          </h1>
        </Link>
        <nav className="ml-auto flex gap-4 sm:gap-6">
          <Button asChild>
            <Link href="/login">
                Connexion Espace Commerçant
                <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </nav>
      </header>
      <main className="flex-1">
        <section className="w-full py-12 md:py-24 lg:py-32 xl:py-48 bg-gray-50">
          <div className="container px-4 md:px-6">
            <div className="grid gap-6 lg:grid-cols-[1fr_400px] lg:gap-12 xl:grid-cols-[1fr_600px]">
              <div className="flex flex-col justify-center space-y-4">
                <div className="space-y-2">
                  <h1 className="text-3xl font-bold tracking-tighter sm:text-5xl xl:text-6xl/none">
                    La solution digitale pour les commerces de Côte d'Ivoire
                  </h1>
                  <p className="max-w-[600px] text-muted-foreground md:text-xl">
                    Générez votre menu digital, gérez vos produits et suivez vos commandes en temps réel. Simple, rapide et efficace.
                  </p>
                </div>
                <div className="flex flex-col gap-2 min-[400px]:flex-row">
                    <Button size="lg" asChild>
                        <Link href="/login">
                            Démarrer
                        </Link>
                    </Button>
                </div>
              </div>
              <Image
                src="https://placehold.co/600x400.png"
                width="600"
                height="400"
                alt="Hero"
                data-ai-hint="restaurant food delivery"
                className="mx-auto aspect-video overflow-hidden rounded-xl object-cover sm:w-full lg:order-last"
              />
            </div>
          </div>
        </section>
        <section id="features" className="w-full py-12 md:py-24 lg:py-32">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <div className="inline-block rounded-lg bg-secondary px-3 py-1 text-sm">Fonctionnalités Clés</div>
                <h2 className="text-3xl font-bold tracking-tighter sm:text-5xl">Tout ce dont vous avez besoin pour réussir</h2>
                <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                  IvoirConnecT vous offre une suite d'outils puissants pour digitaliser votre commerce en toute simplicité.
                </p>
              </div>
            </div>
            <div className="mx-auto grid max-w-5xl items-center gap-6 py-12 lg:grid-cols-3 lg:gap-12">
              <div className="grid gap-1 text-center">
                 <ShoppingCart className="h-10 w-10 mx-auto text-primary"/>
                <h3 className="text-xl font-bold">Gestion des Produits</h3>
                <p className="text-muted-foreground">
                  Ajoutez vos articles, plats, avec plusieurs photos, descriptions et prix en quelques clics.
                </p>
              </div>
               <div className="grid gap-1 text-center">
                 <Settings className="h-10 w-10 mx-auto text-primary"/>
                <h3 className="text-xl font-bold">Configuration Facile</h3>
                <p className="text-muted-foreground">
                  Personnalisez votre page avec votre logo, vos horaires et vos informations de contact.
                </p>
              </div>
               <div className="grid gap-1 text-center">
                 <ClipboardList className="h-10 w-10 mx-auto text-primary"/>
                <h3 className="text-xl font-bold">Suivi des Commandes</h3>
                <p className="text-muted-foreground">
                  Un tableau de bord simple et intuitif pour visualiser et gérer toutes vos commandes.
                </p>
              </div>
            </div>
          </div>
        </section>
        <section className="w-full py-12 md:py-24 lg:py-32 bg-accent text-accent-foreground">
          <div className="container grid items-center justify-center gap-4 px-4 text-center md:px-6">
            <div className="space-y-3">
              <h2 className="text-3xl font-bold tracking-tighter md:text-4xl/tight">
                Prêt à digitaliser votre commerce ?
              </h2>
              <p className="mx-auto max-w-[600px] md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                Contactez-nous pour créer votre espace et commencer à vendre en ligne dès aujourd'hui.
              </p>
            </div>
          </div>
        </section>
      </main>
      <footer className="flex flex-col gap-2 sm:flex-row py-6 w-full shrink-0 items-center px-4 md:px-6 border-t">
        <p className="text-xs text-muted-foreground">&copy; 2024 IvoirConnecT. Tous droits réservés.</p>
        <nav className="sm:ml-auto flex gap-4 sm:gap-6">
          <Link href="#" className="text-xs hover:underline underline-offset-4" prefetch={false}>
            Termes et Conditions
          </Link>
          <Link href="#" className="text-xs hover:underline underline-offset-4" prefetch={false}>
            Politique de Confidentialité
          </Link>
        </nav>
      </footer>
    </div>
  );
}
