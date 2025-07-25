
"use client";

import { useState, FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetFooter, SheetClose } from "@/components/ui/sheet";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import { Logo } from "@/components/icons/logo";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

const products = [
    { id: 1, name: "Alloco & Poulet Braisé", description: "Bananes plantains frites accompagnées de poulet mariné et grillé.", price: 5000, category: "Plats", image: "https://placehold.co/400x300.png", hint: "grilled chicken" },
    { id: 2, name: "Jus de Bissap", description: "Boisson rafraîchissante à base de fleurs d'hibiscus.", price: 1000, category: "Boissons", image: "https://placehold.co/400x300.png", hint: "hibiscus juice" },
    { id: 3, name: "Garba", description: "Attiéké (semoule de manioc) avec du thon frit et des condiments.", price: 1500, category: "Plats", image: "https://placehold.co/400x300.png", hint: "cassava semolina" },
    { id: 4, name: "Frites de Patate Douce", description: "Patates douces croustillantes, légèrement salées.", price: 2000, category: "Accompagnements", image: "https://placehold.co/400x300.png", hint: "sweet potato" },
    { id: 5, name: "Mousse au Chocolat", description: "Dessert onctueux pour les amoureux du cacao.", price: 2500, category: "Desserts", image: "https://placehold.co/400x300.png", hint: "chocolate mousse" },
];

const categories = ["Plats", "Accompagnements", "Desserts", "Boissons"];

type CartItem = {
    product: typeof products[0];
    quantity: number;
}

export default function MenuPage() {
    const [cart, setCart] = useState<CartItem[]>([]);
    const [orderType, setOrderType] = useState("sur-place");
    const [paymentMethod, setPaymentMethod] = useState("espece");
    const { toast } = useToast();
    const [isSheetOpen, setIsSheetOpen] = useState(false);

    const addToCart = (product: typeof products[0]) => {
        setCart(prevCart => {
            const existingItem = prevCart.find(item => item.product.id === product.id);
            if (existingItem) {
                return prevCart.map(item =>
                    item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
                );
            }
            return [...prevCart, { product, quantity: 1 }];
        });
    };

    const removeFromCart = (productId: number) => {
        setCart(prevCart => {
            const existingItem = prevCart.find(item => item.product.id === productId);
            if (existingItem && existingItem.quantity > 1) {
                return prevCart.map(item =>
                    item.product.id === productId ? { ...item, quantity: item.quantity - 1 } : item
                );
            }
            return prevCart.filter(item => item.product.id !== productId);
        });
    };

    const handleOrderSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        // In a real application, you would send the order to the backend here.
        console.log("Order submitted:", {
            cart,
            orderType,
            paymentMethod,
            total: totalPrice,
        });

        toast({
            title: "Commande confirmée !",
            description: "Votre commande a été envoyée avec succès.",
        });

        setCart([]);
        setIsSheetOpen(false); // This will close the sheet
    };

    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

    return (
        <div className="min-h-screen bg-background">
            <header className="bg-card shadow-sm sticky top-0 z-40">
                <div className="container mx-auto px-4 py-4 flex flex-col items-center text-center">
                    <Link href="/" className="mb-2">
                        <Logo className="h-10 w-auto" />
                    </Link>
                    <h1 className="text-3xl font-bold text-primary">Chez Fatou</h1>
                    <p className="text-muted-foreground mt-1 max-w-2xl">Le meilleur de la cuisine ivoirienne, servi avec amour. Venez déguster nos spécialités dans une ambiance chaleureuse et conviviale.</p>
                </div>
            </header>

            <main className="container mx-auto p-4 pb-24">
                {categories.map(category => (
                    <div key={category} className="mb-8">
                        <h2 className="text-2xl font-bold text-primary mb-4">{category}</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {products.filter(p => p.category === category).map(product => (
                                <Card key={product.id} className="overflow-hidden flex flex-col">
                                    <CardContent className="p-0 flex-grow flex flex-col">
                                        <div className="flex">
                                            <div className="p-4 flex-grow">
                                                <h3 className="font-bold">{product.name}</h3>
                                                <p className="text-sm text-muted-foreground mt-1">{product.description}</p>
                                                <p className="font-semibold mt-2">{product.price.toLocaleString('fr-FR')} FCFA</p>
                                            </div>
                                             <div className="flex-shrink-0">
                                                <Image src={product.image} data-ai-hint={product.hint} alt={product.name} width={120} height={120} className="object-cover h-full w-[120px]" />
                                            </div>
                                        </div>
                                    </CardContent>
                                    <div className="p-4 pt-0">
                                         <Button onClick={() => addToCart(product)} className="w-full">
                                            <Plus className="mr-2 h-4 w-4" /> Ajouter
                                        </Button>
                                    </div>
                                </Card>
                            ))}
                        </div>
                    </div>
                ))}
            </main>
            
            {totalItems > 0 && (
                <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
                    <SheetTrigger asChild>
                        <footer className="fixed bottom-0 left-0 right-0 bg-primary text-primary-foreground p-4 shadow-lg cursor-pointer hover:bg-primary/90 transition-colors">
                            <div className="container mx-auto flex justify-between items-center">
                                <div className="flex items-center gap-2">
                                  <ShoppingCart />
                                  <span>{totalItems} article{totalItems > 1 ? 's' : ''} dans le panier</span>
                                </div>
                                <div className="font-bold">{totalPrice.toLocaleString('fr-FR')} FCFA</div>
                            </div>
                        </footer>
                    </SheetTrigger>
                    <SheetContent className="flex flex-col">
                        <SheetHeader>
                            <SheetTitle>Valider ma commande</SheetTitle>
                        </SheetHeader>
                        <div className="flex-grow overflow-y-auto pr-4 -mr-4">
                            <form id="order-form" onSubmit={handleOrderSubmit} className="space-y-4 my-4">
                                {cart.map(item => (
                                    <div key={item.product.id} className="flex items-center justify-between">
                                        <div>
                                            <p className="font-medium">{item.product.name}</p>
                                            <p className="text-sm text-muted-foreground">{(item.product.price * item.quantity).toLocaleString('fr-FR')} FCFA</p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Button variant="outline" size="icon" className="h-8 w-8" type="button" onClick={() => removeFromCart(item.product.id)}><Minus className="h-4 w-4" /></Button>
                                            <span>{item.quantity}</span>
                                            <Button variant="outline" size="icon" className="h-8 w-8" type="button" onClick={() => addToCart(item.product)}><Plus className="h-4 w-4" /></Button>
                                        </div>
                                    </div>
                                ))}
                            
                                <Separator />
                                <div className="space-y-4">
                                <RadioGroup defaultValue="sur-place" onValueChange={setOrderType}>
                                  <Label>Type de commande</Label>
                                  <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="sur-place" id="sur-place" />
                                    <Label htmlFor="sur-place">Sur Place</Label>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="a-livrer" id="a-livrer" />
                                    <Label htmlFor="a-livrer">À Livrer</Label>
                                  </div>
                                </RadioGroup>
                                
                                {orderType === 'sur-place' ? (
                                     <div className="grid w-full max-w-sm items-center gap-1.5">
                                        <Label htmlFor="table-number">Numéro de table</Label>
                                        <Input type="text" id="table-number" placeholder="Ex: 5B" />
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                         <div className="grid w-full max-w-sm items-center gap-1.5">
                                            <Label htmlFor="client-name">Nom du client</Label>
                                            <Input type="text" id="client-name" placeholder="Ex: Kouassi Jean" required />
                                        </div>
                                        <div className="grid w-full max-w-sm items-center gap-1.5">
                                            <Label htmlFor="phone-number">Numéro de téléphone</Label>
                                            <Input type="tel" id="phone-number" placeholder="Ex: 0707070707" required />
                                        </div>
                                        <div className="grid w-full max-w-sm items-center gap-1.5">
                                            <Label htmlFor="delivery-address">Adresse de livraison</Label>
                                            <Textarea id="delivery-address" placeholder="Ex: Cocody Angré 7ème tranche" required />
                                        </div>
                                    </div>
                                )}

                                <Separator />

                                <RadioGroup defaultValue="espece" onValueChange={setPaymentMethod}>
                                  <Label>Mode de paiement</Label>
                                  <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="espece" id="espece" />
                                    <Label htmlFor="espece">Espèce</Label>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="mobile" id="mobile" />
                                    <Label htmlFor="mobile">Mobile Money</Label>
                                  </div>
                                </RadioGroup>
                            </div>
                            </form>
                        </div>
                        <SheetFooter className="mt-auto">
                            <div className="w-full space-y-2">
                                <div className="flex justify-between font-bold text-lg">
                                    <span>Total</span>
                                    <span>{totalPrice.toLocaleString('fr-FR')} FCFA</span>
                                </div>
                                <Button type="submit" form="order-form" className="w-full" size="lg">Confirmer la commande</Button>
                            </div>
                        </SheetFooter>
                    </SheetContent>
                </Sheet>
            )}
        </div>
    );
}
