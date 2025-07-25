import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, ShoppingBasket, Settings, ClipboardList } from "lucide-react";
import { Logo } from "@/components/icons/logo";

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
          <Button asChild className="bg-accent hover:bg-accent/90 text-accent-foreground">
            <Link href="/signup" prefetch={false}>
              S'inscrire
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
                    IvoirConnecT : Votre commerce, en ligne.
                  </h1>
                  <p className="max-w-[600px] text-muted-foreground md:text-xl">
                    La plateforme tout-en-un pour les commerces, restaurants et boutiques de Côte d'Ivoire. Créez votre page, gérez vos produits et recevez des commandes en quelques clics.
                  </p>
                </div>
                <div className="flex flex-col gap-2 min-[400px]:flex-row">
                  <Button size="lg" asChild>
                    <Link href="/signup" prefetch={false}>
                      Commencer gratuitement
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                  <Button size="lg" variant="secondary" asChild>
                     <Link href="/menu/demo" prefetch={false}>
                      Voir une démo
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
                  <Settings className="h-8 w-8 text-accent" />
                  <CardTitle>Personnalisation Facile</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">Personnalisez votre page avec votre logo, description et horaires d'ouverture pour refléter votre marque.</p>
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
