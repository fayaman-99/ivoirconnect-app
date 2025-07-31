
import { getEstablishmentSettings, getCategoriesAndProducts, CategoryWithProducts } from "@/lib/database"
import Image from "next/image"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { notFound } from "next/navigation"
import { Clock } from "lucide-react"

type MenuPageProps = {
  params: {
    establishmentId: string
  }
}

export default async function MenuPage({ params }: MenuPageProps) {
  const settings = await getEstablishmentSettings(params.establishmentId)
  const categoriesAndProducts = await getCategoriesAndProducts(params.establishmentId)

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
                {settings.logoUrl ? (
                    <Image
                    src={settings.logoUrl}
                    alt={`Logo de ${settings.name}`}
                    width={200}
                    height={200}
                    className="rounded-lg object-cover w-full aspect-square"
                    />
                ) : (
                   <div className="bg-muted rounded-lg w-full aspect-square flex items-center justify-center">
                      <p className="text-sm text-muted-foreground">Pas de logo</p>
                   </div>
                )
              }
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
            <h2 className="text-2xl font-bold mb-6 text-center">Notre Menu</h2>
            {categoriesAndProducts.length > 0 ? (
                <div className="grid gap-8">
                    {categoriesAndProducts.map(category => (
                        <div key={category.id}>
                            <h3 className="text-xl font-bold tracking-tight mb-4 border-b pb-2">{category.name}</h3>
                            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                {category.products.map(product => (
                                    <Card key={product.id} className="flex flex-col">
                                        {product.imageUrls && product.imageUrls.length > 0 && (
                                          <div className="relative w-full h-48">
                                            <Image
                                              src={product.imageUrls[0]}
                                              alt={`Photo de ${product.name}`}
                                              layout="fill"
                                              objectFit="cover"
                                              className="rounded-t-lg"
                                            />
                                          </div>
                                        )}
                                        <CardHeader className="flex-grow">
                                            <CardTitle className="text-lg">{product.name}</CardTitle>
                                             {product.description && <CardDescription>{product.description}</CardDescription>}
                                        </CardHeader>
                                        <CardContent>
                                            <p className="text-lg font-semibold text-primary">{product.price} FCFA</p>
                                        </CardContent>
                                    </Card>
                                ))}
                                 {category.products.length === 0 && (
                                     <p className="text-sm text-muted-foreground col-span-full">Aucun produit dans cette catégorie pour le moment.</p>
                                 )}
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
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
            )}
          </div>

        </div>
      </main>
      
       <footer className="flex flex-col gap-2 sm:flex-row py-6 w-full shrink-0 items-center px-4 md:px-6 border-t bg-white">
        <p className="text-xs text-muted-foreground">&copy; 2024 {settings.name || "IvoirConnecT"}.</p>
      </footer>
    </div>
  )
}
