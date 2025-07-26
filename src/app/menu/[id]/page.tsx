

"use client";

import { useState, useEffect, FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetFooter } from "@/components/ui/sheet";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import { Logo } from "@/components/icons/logo";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import type { Establishment, Product, Category, CartItem, Order } from "./types";
import { collection, addDoc, serverTimestamp, getDocs, query, where, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";

export default function MenuPage() {
    const [establishment, setEstablishment] = useState<Establishment | null>(null);
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);

    const [cart, setCart] = useState<CartItem[]>([]);
    const [orderType, setOrderType] = useState("sur-place");
    const [paymentMethod, setPaymentMethod] = useState("espece");
    const { toast } = useToast();
    const [isSheetOpen, setIsSheetOpen] = useState(false);
    
    const params = useParams();
    const slug = params.id as string;

    useEffect(() => {
        const getEstablishmentData = async () => {
            if (!slug) return;
            setLoading(true);
            try {
                const establishmentsRef = collection(db, "establishments");
                const q = query(establishmentsRef, where("slug", "==", slug));
                const querySnapshot = await getDocs(q);

                if (querySnapshot.empty) {
                    setEstablishment(null);
                    setLoading(false);
                    return;
                }

                const establishmentDoc = querySnapshot.docs[0];
                const establishmentData = establishmentDoc.data();
                const establishmentId = establishmentDoc.id;

                const productsRef = collection(db, "establishments", establishmentId, "products");
                const productsQuery = query(productsRef, orderBy("position"));
                const productsSnapshot = await getDocs(productsQuery);
                const fetchedProducts = productsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));

                const fetchedCategories = [...new Set(fetchedProducts.map(p => p.category))].sort();

                const fetchedEstablishment: Establishment = {
                    id: establishmentId,
                    name: establishmentData.name,
                    description: establishmentData.description,
                    slug: establishmentData.slug,
                    openingHours: establishmentData.openingHours,
                    logoUrl: establishmentData.logoUrl,
                };
                
                setEstablishment(fetchedEstablishment);
                setProducts(fetchedProducts);
                setCategories(fetchedCategories);

            } catch (error) {
                console.error("Error fetching establishment data:", error);
                 setEstablishment(null);
            } finally {
                setLoading(false);
            }
        };
        
        if (slug) {
          getEstablishmentData();
        }
        
    }, [slug]);


    const addToCart = (product: Product) => {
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

    const removeFromCart = (productId: string) => {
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

    const handleOrderSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!establishment) return;

        const formData = new FormData(e.currentTarget);

        const orderData: Partial<Order> = {
            establishmentId: establishment.id,
            items: cart.map(item => ({ 
                productId: item.product.id,
                name: item.product.name,
                quantity: item.quantity,
                price: parseFloat(item.product.price)
            })),
            total: totalPrice,
            status: "En attente",
            type: orderType === "sur-place" ? "Sur place" : "Livraison",
            paymentMethod: paymentMethod,
            createdAt: serverTimestamp(),
        };

        if (orderType === "sur-place") {
            orderData.customer = `Table ${formData.get("table-number") as string}`;
        } else {
            orderData.customer = formData.get("client-name") as string;
            orderData.phone = formData.get("phone-number") as string;
            orderData.address = formData.get("delivery-address") as string;
        }

        try {
            const ordersRef = collection(db, "establishments", establishment.id, "orders");
            await addDoc(ordersRef, orderData);

            toast({
                title: "Commande confirmée !",
                description: "Votre commande a été envoyée avec succès.",
            });

            setCart([]);
            setIsSheetOpen(false);
        } catch (error) {
            console.error("Error writing document: ", error);
            toast({
                title: "Erreur",
                description: "Impossible de passer la commande. Veuillez réessayer.",
                variant: "destructive",
            });
        }
    };

    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = cart.reduce((sum, item) => sum + parseFloat(item.product.price) * item.quantity, 0);


    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <p>Chargement du menu...</p>
            </div>
        )
    }

    if (!establishment) {
        return (
            <div className="flex items-center justify-center min-h-screen text-center p-4">
                <div>
                    <h1 className="text-2xl font-bold mb-2">Oups! Établissement introuvable.</h1>
                    <p className="text-muted-foreground">Le lien est peut-être incorrect ou l'établissement n'existe plus. <br/>Veuillez vérifier auprès du commerçant.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background">
            <header className="bg-card shadow-sm sticky top-0 z-40">
                <div className="container mx-auto px-4 py-4 flex flex-col items-center text-center">
                    {establishment.logoUrl ? (
                         <Image src={establishment.logoUrl} alt={`Logo de ${establishment.name}`} width={80} height={80} className="rounded-full object-cover mb-4" />
                    ): (
                        <div className="mb-2">
                           <Logo className="h-10 w-auto" />
                        </div>
                    )}
                    <h1 className="text-3xl font-bold text-primary">{establishment.name}</h1>
                    <p className="text-muted-foreground mt-1 max-w-2xl">{establishment.description}</p>
                </div>
            </header>

            <main className="container mx-auto p-4 pb-24">
                {categories.map(category => (
                    <div key={category} className="mb-8">
                        <h2 className="text-2xl font-bold text-primary mb-4">{category}</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {products.filter(p => p.category === category).map(product => (
                                <Card key={product.id} className="overflow-hidden flex flex-col">
                                    {product.imageUrl && (
                                        <div className="relative w-full h-48">
                                            <Image 
                                                src={product.imageUrl} 
                                                alt={product.name} 
                                                fill
                                                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                                className="object-cover" 
                                            />
                                        </div>
                                    )}
                                    <div className="p-4 flex-grow flex flex-col">
                                        <div className="flex-grow">
                                            <h3 className="font-bold text-lg">{product.name}</h3>
                                            <p className="text-sm text-muted-foreground mt-1">{product.description}</p>
                                        </div>
                                        <div className="flex justify-between items-center mt-4">
                                            <p className="font-semibold text-lg">{parseInt(product.price).toLocaleString('fr-FR')} FCFA</p>
                                            <Button onClick={() => addToCart(product)} size="sm">
                                                <Plus className="mr-2 h-4 w-4" /> Ajouter
                                            </Button>
                                        </div>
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
                                            <p className="text-sm text-muted-foreground">{(parseFloat(item.product.price) * item.quantity).toLocaleString('fr-FR')} FCFA</p>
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
                                <RadioGroup defaultValue="sur-place" onValueChange={setOrderType} name="orderType">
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
                                        <Input type="text" id="table-number" name="table-number" placeholder="Ex: 5B" />
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                         <div className="grid w-full max-w-sm items-center gap-1.5">
                                            <Label htmlFor="client-name">Nom du client</Label>
                                            <Input type="text" id="client-name" name="client-name" placeholder="Ex: Kouassi Jean" required />
                                        </div>
                                        <div className="grid w-full max-w-sm items-center gap-1.5">
                                            <Label htmlFor="phone-number">Numéro de téléphone</Label>
                                            <Input type="tel" id="phone-number" name="phone-number" placeholder="Ex: 0707070707" required />
                                        </div>
                                        <div className="grid w-full max-w-sm items-center gap-1.5">
                                            <Label htmlFor="delivery-address">Adresse de livraison</Label>
                                            <Textarea id="delivery-address" name="delivery-address" placeholder="Ex: Cocody Angré 7ème tranche" required />
                                        </div>
                                    </div>
                                )}

                                <Separator />

                                <RadioGroup defaultValue="espece" onValueChange={setPaymentMethod} name="paymentMethod">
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

    