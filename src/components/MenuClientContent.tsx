
"use client"

import { useState, useMemo } from 'react';
import { CategoryWithProducts, Product, EstablishmentSettings } from "@/lib/interfaces";
import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Clock, MapPin, ShoppingCart, Plus, Minus, Trash2, Send, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetFooter } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { saveOrderAction, OrderFormData } from "@/lib/actions";

// --- Types ---
type CartItem = Product & { quantity: number };

interface MenuClientContentProps {
    settings: EstablishmentSettings;
    initialCategories: CategoryWithProducts[];
    establishmentId: string;
}

// --- Composant WhatsApp ---
const WhatsAppButton = ({ phoneNumber }: { phoneNumber: string }) => {
  // Nettoyer le numéro pour ne garder que les chiffres
  const cleanedNumber = phoneNumber.replace(/\D/g, '');
  const whatsappUrl = `https://wa.me/${cleanedNumber}`;

  return (
    <div className="flex items-center gap-4 mt-4">
        <span className="font-medium text-muted-foreground">{phoneNumber}</span>
        <Button asChild>
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
            </svg>
            Contacter
          </a>
        </Button>
    </div>
  );
};


// --- Composant Client pour l'interactivité ---
export function MenuClientContent({ settings, initialCategories, establishmentId }: MenuClientContentProps) {
  // --- États ---
  const [categoriesAndProducts, setCategoriesAndProducts] = useState<CategoryWithProducts[]>(initialCategories);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [orderStatus, setOrderStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [orderError, setOrderError] = useState<string | null>(null);
  const [formData, setFormData] = useState<Omit<OrderFormData, 'items'>>({
      customerName: '',
      deliveryInfo: '',
      customerPhone: '',
      paymentMethod: 'Espèce',
  });

  // --- Logique du panier ---
  const addToCart = (product: Product) => {
    setCart(currentCart => {
      const existingItem = currentCart.find(item => item.id === product.id);
      if (existingItem) {
        return currentCart.map(item =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...currentCart, { ...product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      setCart(currentCart => currentCart.filter(item => item.id !== productId));
    } else {
      setCart(currentCart =>
        currentCart.map(item =>
          item.id === productId ? { ...item, quantity: newQuantity } : item
        )
      );
    }
  };

  const removeFromCart = (productId: string) => {
    setCart(currentCart => currentCart.filter(item => item.id !== productId));
  };
  
  const cartTotal = useMemo(() => {
      return cart.reduce((total, item) => total + item.price * item.quantity, 0);
  }, [cart]);

  const cartItemCount = useMemo(() => {
      return cart.reduce((total, item) => total + item.quantity, 0);
  }, [cart]);


  // --- Logique de commande ---
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      setFormData({ ...formData, [e.target.name]: e.target.value });
  };
  
  const handlePaymentChange = (value: 'Espèce' | 'Mobile Money') => {
      setFormData({ ...formData, paymentMethod: value });
  };

  const handleSubmitOrder = async () => {
      if (!establishmentId) return;
      setOrderStatus('loading');
      setOrderError(null);

      const orderData: OrderFormData = {
          ...formData,
          items: cart.map(item => ({
              productId: item.id,
              name: item.name,
              quantity: item.quantity,
              price: item.price
          }))
      };
      
      try {
          const result = await saveOrderAction(orderData, establishmentId);
          if (result.error) throw new Error(result.error);
          
          setOrderStatus('success');
          setCart([]); // Vider le panier
          // Ferme la feuille après un court délai pour que l'utilisateur voie le message de succès
          setTimeout(() => {
              setIsSheetOpen(false);
               // Réinitialiser le formulaire après un court délai pour que la transition soit fluide
              setTimeout(() => {
                 setOrderStatus('idle');
              }, 500);
          }, 3000);

      } catch (error: any) {
          setOrderStatus('error');
          setOrderError(error.message || "Une erreur est survenue.");
      }
  };


  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <header className="px-4 lg:px-6 h-14 flex items-center shadow-sm bg-white sticky top-0 z-20 justify-between">
        <div className="flex items-center">
           {settings.logoUrl ? (
                <Image
                    src={settings.logoUrl}
                    alt={`Logo de ${settings.name}`}
                    width={40}
                    height={40}
                    className="rounded-full object-cover w-10 h-10"
                />
            ) : (
                <h1 className="text-xl md:text-2xl font-bold">
                    <span className="text-primary">Ivoir</span><span className="text-accent">ConnecT</span>
                </h1>
            )}
        </div>
        
        <Sheet open={isSheetOpen} onOpenChange={(open) => {
            setIsSheetOpen(open);
            // Réinitialiser l'état de la commande si la feuille est fermée manuellement avant le succès
            if (!open && orderStatus !== 'success') {
                setOrderStatus('idle');
                setOrderError(null);
            }
        }}>
          <SheetTrigger asChild>
            <Button variant="outline" className="relative">
              <ShoppingCart className="h-5 w-5 md:mr-2" />
              <span className="hidden md:inline">Panier</span>
              {cartItemCount > 0 && (
                <span className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs">
                  {cartItemCount}
                </span>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent className="flex flex-col">
             <SheetHeader>
                <SheetTitle>Votre Commande</SheetTitle>
            </SheetHeader>
            {orderStatus === 'success' ? (
                <div className="flex flex-col items-center justify-center h-full text-center p-4">
                    <CheckCircle className="w-16 h-16 text-green-500 mb-4" />
                    <h3 className="text-xl font-bold">Commande envoyée !</h3>
                    <p className="text-muted-foreground">Votre commande a été reçue avec succès.</p>
                </div>
            ) : cart.length > 0 ? (
              <>
                <div className="flex-1 overflow-y-auto pr-4 -mr-4">
                  {cart.map(item => (
                    <div key={item.id} className="flex items-center gap-4 py-2 border-b">
                      <div className="flex-1">
                        <p className="font-semibold">{item.name}</p>
                        <p className="text-sm text-muted-foreground">{item.price} FCFA</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQuantity(item.id, item.quantity - 1)}><Minus className="h-4 w-4" /></Button>
                        <span>{item.quantity}</span>
                        <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQuantity(item.id, item.quantity + 1)}><Plus className="h-4 w-4" /></Button>
                      </div>
                       <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => removeFromCart(item.id)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  ))}
                  <div className="mt-4">
                     <div className="grid gap-2">
                        <Label htmlFor="deliveryInfo">Adresse de livraison ou N° de table <span className="text-destructive">*</span></Label>
                        <Input id="deliveryInfo" name="deliveryInfo" value={formData.deliveryInfo} onChange={handleInputChange} required disabled={orderStatus === 'loading'} />
                    </div>
                    <div className="grid gap-2 mt-2">
                        <Label htmlFor="customerName">Nom (facultatif)</Label>
                        <Input id="customerName" name="customerName" value={formData.customerName} onChange={handleInputChange} disabled={orderStatus === 'loading'} />
                    </div>
                    <div className="grid gap-2 mt-2">
                        <Label htmlFor="customerPhone">Numéro de téléphone (facultatif)</Label>
                        <Input id="customerPhone" name="customerPhone" type="tel" value={formData.customerPhone} onChange={handleInputChange} disabled={orderStatus === 'loading'} />
                    </div>
                    <div className="grid gap-2 mt-4">
                        <Label>Méthode de paiement</Label>
                        <RadioGroup defaultValue="Espèce" name="paymentMethod" value={formData.paymentMethod} onValueChange={handlePaymentChange} className="flex gap-4" disabled={orderStatus === 'loading'}>
                            <div className="flex items-center space-x-2">
                                <RadioGroupItem value="Espèce" id="cash" />
                                <Label htmlFor="cash">Espèce</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <RadioGroupItem value="Mobile Money" id="mobile" />
                                <Label htmlFor="mobile">Mobile Money</Label>
                            </div>
                        </RadioGroup>
                    </div>
                  </div>

                </div>
                 <SheetFooter className="mt-auto pt-4 border-t">
                    <div className="w-full">
                        <div className="flex justify-between font-bold text-lg mb-4">
                            <span>Total</span>
                            <span>{cartTotal} FCFA</span>
                        </div>
                        {orderError && <p className="text-sm text-destructive text-center mb-2">{orderError}</p>}
                        <Button size="lg" className="w-full" onClick={handleSubmitOrder} disabled={!formData.deliveryInfo || orderStatus === 'loading'}>
                            {orderStatus === 'loading' ? 'Envoi en cours...' : 'Passer la commande'}
                            <Send className="ml-2 h-4 w-4" />
                        </Button>
                    </div>
                </SheetFooter>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-4">
                  <ShoppingCart className="w-16 h-16 text-muted-foreground mb-4" />
                  <h3 className="text-xl font-bold">Votre panier est vide</h3>
                  <p className="text-muted-foreground">Ajoutez des produits depuis le menu.</p>
              </div>
            )}
           
          </SheetContent>
        </Sheet>
      </header>

      <main className="flex-1 py-8 md:py-12">
        <div className="container px-4 md:px-6">
          <div className="grid gap-4 md:gap-8 md:grid-cols-[1fr] lg:grid-cols-[200px_1fr]">
            <aside className="flex flex-col items-center md:items-start">
                {settings.logoUrl ? (
                    <Image
                    src={settings.logoUrl}
                    alt={`Logo de ${settings.name}`}
                    width={200}
                    height={200}
                    className="rounded-lg object-cover w-32 h-32 md:w-full md:h-auto md:aspect-square"
                    priority
                    />
                ) : (
                   <div className="bg-muted rounded-lg w-32 h-32 md:w-full md:aspect-square flex items-center justify-center">
                      <p className="text-sm text-muted-foreground">Pas de logo</p>
                   </div>
                )}
            </aside>
            <div className="flex flex-col gap-4 text-center md:text-left">
                <div className="space-y-2">
                    <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl">{settings.name}</h1>
                    {settings.description && (
                        <p className="text-muted-foreground">{settings.description}</p>
                    )}
                </div>
                <div className="space-y-2">
                    {settings.hours && (
                        <div className="flex items-center justify-center md:justify-start gap-2 text-sm text-muted-foreground">
                            <Clock className="h-4 w-4 flex-shrink-0" />
                            <p className="whitespace-pre-wrap">{settings.hours}</p>
                        </div>
                    )}
                    {settings.location && (
                        <div className="flex items-center justify-center md:justify-start gap-2 text-sm text-muted-foreground">
                            <MapPin className="h-4 w-4 flex-shrink-0" />
                            <p>{settings.location}</p>
                        </div>
                    )}
                </div>
                {settings.whatsappNumber && <div className="flex justify-center md:justify-start"><WhatsAppButton phoneNumber={settings.whatsappNumber} /></div>}
            </div>
          </div>
          
          <div className="mt-12">
            <h2 className="text-2xl font-bold mb-6 text-center">Notre Menu</h2>
            {categoriesAndProducts.length > 0 ? (
                <div className="grid gap-8">
                    {categoriesAndProducts.map(category => (
                        <div key={category.id}>
                            <h3 className="text-xl font-bold tracking-tight mb-4 border-b pb-2">{category.name}</h3>
                            <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                {category.products.map(product => (
                                    <Card key={product.id} className={cn("flex flex-col relative", product.isOutOfStock && "opacity-60")}>
                                        {product.isOutOfStock && (
                                            <div className="absolute inset-0 bg-white/70 flex items-center justify-center rounded-lg z-10 pointer-events-none">
                                                <span className="inline-block bg-destructive text-destructive-foreground font-bold py-1 px-3 rounded-full">
                                                    Indisponible
                                                </span>
                                            </div>
                                        )}
                                        {product.imageUrl && (
                                          <div className="relative w-full h-48">
                                            <Image
                                              src={product.imageUrl}
                                              alt={`Photo de ${product.name}`}
                                              fill
                                              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                              className="rounded-t-lg object-cover"
                                            />
                                          </div>
                                        )}
                                        <CardHeader className="flex-grow">
                                            <CardTitle className="text-lg">{product.name}</CardTitle>
                                             {product.description && <CardDescription>{product.description}</CardDescription>}
                                        </CardHeader>
                                        <CardContent>
                                            <div className="flex justify-between items-center">
                                                <p className="text-lg font-semibold text-primary">{product.price} FCFA</p>
                                                <Button size="sm" onClick={() => addToCart(product)} disabled={product.isOutOfStock}>
                                                    <Plus className="h-4 w-4 mr-2" />
                                                    Ajouter
                                                </Button>
                                            </div>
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
                        <div className="flex flex-col items-center gap-2 text-center p-4">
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
