
import { getEstablishmentSettings } from "@/lib/database"
import Image from "next/image"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { notFound } from "next/navigation"
import { Clock } from "lucide-react"

type MenuPageProps = {
  params: {
    establishmentId: string
  }
}

export default async function MenuPage({ params }: MenuPageProps) {
  const settings = await getEstablishmentSettings(params.establishmentId)

  if (!settings) {
    notFound()
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
       <header className="px-4 lg:px-6 h-14 flex items-center shadow-sm bg-white">
        <div className="flex items-center justify-center">
          <h1 className="text-2xl font-bold">
            <span className="text-primary">Ivoir</span><span className="text-accent">ConnecT</span>
          </h1>
        </div>
      </header>

      <main className="flex-1 py-8 md:py-12">
        <div className="container px-4 md:px-6">
          <div className="grid gap-8 md:grid-cols-[150px_1fr] lg:grid-cols-[200px_1fr]">
            
            <aside>
                {settings.logoUrl && (
                    <Image
                    src={settings.logoUrl}
                    alt={`Logo de ${settings.name}`}
                    width={200}
                    height={200}
                    className="rounded-lg object-cover w-full aspect-square"
                    />
                )}
            </aside>

            <div className="flex flex-col gap-4">
                <div className="space-y-2">
                    <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl">{settings.name}</h1>
                    {settings.description && (
                        <p className="text-muted-foreground">{settings.description}</p>
                    )}
                </div>

                {settings.hours && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        <p className="whitespace-pre-wrap">{settings.hours}</p>
                    </div>
                )}
            </div>
          </div>
          
          <div className="mt-12">
            <h2 className="text-2xl font-bold mb-4">Notre Menu</h2>
             <Card>
                <CardContent className="pt-6">
                    <div className="flex flex-col items-center gap-2 text-center">
                    <h3 className="text-xl font-bold tracking-tight">
                        Aucun produit disponible pour le moment
                    </h3>
                    <p className="text-sm text-muted-foreground">
                        Revenez bientôt pour découvrir nos offres.
                    </p>
                    </div>
                </CardContent>
             </Card>
          </div>

        </div>
      </main>
      
       <footer className="flex flex-col gap-2 sm:flex-row py-6 w-full shrink-0 items-center px-4 md:px-6 border-t bg-white">
        <p className="text-xs text-muted-foreground">&copy; 2024 {settings.name || "IvoirConnecT"}.</p>
      </footer>
    </div>
  )
}
