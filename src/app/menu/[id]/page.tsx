
"use client";

import { useState, useEffect, FormEvent, useMemo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetFooter } from "@/components/ui/sheet";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Minus, Plus, ShoppingCart, MessageCircle, Send, X } from "lucide-react";
import { Logo } from "@/components/icons/logo";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import type { Establishment, Product, Category, CartItem, Order, ChatMessage, ChatSession } from "@/types";
import { collection, addDoc, serverTimestamp, getDocs, query, where, orderBy, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { getAnonymousCustomerId, getChatSession, sendMessage, onNewMessage } from './chat-service';


const WhatsAppIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.35 3.43 16.84L2.05 22L7.31 20.62C8.75 21.39 10.36 21.82 12.04 21.82C17.5 21.82 21.95 17.37 21.95 11.91C21.95 6.45 17.5 2 12.04 2M12.04 3.67C16.56 3.67 20.28 7.38 20.28 11.91C20.28 16.44 16.56 20.15 12.04 20.15C10.48 20.15 8.99 19.76 7.67 19.03L7.15 18.73L4.5 19.55L5.33 17L5.03 16.47C4.24 15.13 3.8 13.57 3.8 11.91C3.8 7.38 7.52 3.67 12.04 3.67M9.13 7.82C8.91 7.32 8.68 7.31 8.5 7.31C8.35 7.31 8.1 7.31 7.85 7.31C7.6 7.31 7.29 7.4 7.03 7.65C6.77 7.9 6.13 8.5 6.13 9.71C6.13 10.92 7.06 12.11 7.21 12.31C7.36 12.52 9.05 15.11 11.64 16.15C13.84 17.06 14.26 16.87 14.68 16.82C15.1 16.77 16.24 16.16 16.49 15.54C16.74 14.92 16.74 14.39 16.64 14.29C16.54 14.19 16.39 14.14 16.14 14.04C15.89 13.94 14.75 13.38 14.5 13.28C14.25 13.18 14.09 13.13 13.94 13.33C13.79 13.53 13.28 14.14 13.13 14.29C12.98 14.44 12.83 14.49 12.58 14.39C12.33 14.29 11.41 13.97 10.29 13C9.37 12.23 8.76 11.33 8.59 11.03C8.42 10.73 8.54 10.59 8.69 10.44C8.82 10.31 8.97 10.11 9.12 9.96C9.27 9.81 9.32 9.71 9.42 9.56C9.52 9.41 9.47 9.26 9.37 9.06C9.27 8.86 8.82 7.72 8.62 7.22" />
    </svg>
);

const Chatbot = ({ establishment }: { establishment: Establishment }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [chatSession, setChatSession] = useState<ChatSession | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSending, setIsSending] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    useEffect(() => {
        if (!isOpen) {
            setChatSession(null);
            setIsLoading(true);
            return;
        }
        
        setIsLoading(true);
        const customerId = getAnonymousCustomerId();
        getChatSession(establishment.id, customerId)
            .then(session => {
                setChatSession(session);
            })
            .catch(err => {
                console.error("Failed to start chat session", err);
            })
            .finally(() => {
                setIsLoading(false);
            });
            
    }, [isOpen, establishment.id]);

    useEffect(() => {
        if (!chatSession) return;

        const unsubscribe = onNewMessage(chatSession.id, (newMessages) => {
            setMessages(newMessages);
        });

        return () => unsubscribe();
    }, [chatSession]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || !chatSession || isSending) return;

        const userMessage = input;
        setInput('');
        setIsSending(true);

        try {
            await sendMessage(chatSession.id, userMessage, true, establishment);
        } catch (error) {
            console.error('Error sending message:', error);
             setMessages(prev => [...prev, {
                id: Date.now().toString(),
                text: "Désolé, une erreur est survenue. Veuillez réessayer.",
                isUser: false,
                isBot: true,
                isError: true,
                timestamp: { toDate: () => new Date() } as any
            }]);
        } finally {
            setIsSending(false);
        }
    };

    if (!isOpen) {
        return (
            <Button
                className="fixed bottom-4 right-4 rounded-full h-16 w-16 shadow-lg"
                onClick={() => setIsOpen(true)}
            >
                <MessageCircle className="h-8 w-8" />
            </Button>
        );
    }
    
    return (
        <div className="fixed bottom-4 right-4 w-[350px] h-[500px] bg-card rounded-lg shadow-2xl flex flex-col z-50">
             <header className="bg-primary text-primary-foreground p-4 rounded-t-lg flex justify-between items-center">
                <h3 className="font-bold text-lg">Assistance</h3>
                <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-primary/80" onClick={() => setIsOpen(false)}>
                    <X className="h-5 w-5" />
                </Button>
            </header>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {isLoading && (
                    <div className="flex justify-center items-center h-full">
                        <p className="text-sm text-muted-foreground">Initialisation du chat...</p>
                    </div>
                )}
                {!isLoading && messages.map((msg) => (
                    <div key={msg.id} className={cn("flex", msg.isUser ? "justify-end" : "justify-start")}>
                        <div className={cn("rounded-lg px-3 py-2 max-w-xs", msg.isUser ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground", msg.isError && "bg-destructive")}>
                            <p className="text-sm">{msg.text}</p>
                        </div>
                    </div>
                ))}
                {isSending && (
                    <div className="flex justify-start">
                         <div className="rounded-lg px-3 py-2 max-w-xs bg-muted text-muted-foreground">
                            <p className="text-sm animate-pulse">...</p>
                        </div>
                    </div>
                )}
                 <div ref={messagesEndRef} />
            </div>
            <form onSubmit={handleSendMessage} className="p-4 border-t">
                <div className="relative">
                    <Input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Posez votre question..."
                        className="pr-12"
                        disabled={isLoading || isSending}
                    />
                    <Button type="submit" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8" disabled={!input.trim() || isLoading || isSending}>
                        <Send className="h-4 w-4" />
                    </Button>
                </div>
            </form>
        </div>
    );
};

export default function MenuPage() {
    const [establishment, setEstablishment] = useState<Establishment | null>(null);
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedCategory, setSelectedCategory] = useState<string | null>('all');
    const [searchTerm, setSearchTerm] = useState("");

    const [cart, setCart] = useState<CartItem[]>([]);
    const [paymentMethod, setPaymentMethod] = useState("espece");
    const { toast } = useToast();
    const [isSheetOpen, setIsSheetOpen] = useState(false);
    const formRef = useRef<HTMLFormElement>(null);

    const params = useParams();
    const slug = params.id as string;

    // Effect for fetching establishment data
    useEffect(() => {
        if (!slug) {
            setLoading(false);
            return;
        }
        
        let unsubEstablishment: (() => void) | undefined;
        let unsubProducts: (() => void) | undefined;
        let unsubCategories: (() => void) | undefined;

        const getEstablishmentData = async () => {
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
                const establishmentData = { id: establishmentDoc.id, ...establishmentDoc.data() } as Establishment;

                setEstablishment(establishmentData);

                // Set up listeners
                unsubProducts = onSnapshot(query(collection(db, "establishments", establishmentData.id, "products"), orderBy("position")), (snapshot) => {
                    setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)));
                });
                
                unsubCategories = onSnapshot(query(collection(db, "establishments", establishmentData.id, "categories"), orderBy("createdAt", "asc")), (snapshot) => {
                    setCategories(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category)));
                });

            } catch (error) {
                console.error("Error fetching establishment data:", error);
                 setEstablishment(null);
                 toast({
                     variant: 'destructive',
                     title: 'Erreur',
                     description: "Impossible de charger les données de l'établissement."
                 })
            } finally {
                setLoading(false);
            }
        };
        
        getEstablishmentData();
        
        return () => {
            unsubEstablishment?.();
            unsubProducts?.();
            unsubCategories?.();
        }
        
    }, [slug, toast]);
    

    const filteredProducts = useMemo(() => {
        let prods = products.filter(p => p.isAvailable); 

        if (selectedCategory && selectedCategory !== 'all') {
            prods = prods.filter(product => product.categoryId === selectedCategory);
        }

        if (searchTerm) {
            prods = prods.filter(product =>
                product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                product.description.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }
        
        return prods;
    }, [products, selectedCategory, searchTerm]);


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
        const customerName = formData.get("client-name") as string;
        const customerPhone = formData.get("phone-number") as string;
        const customerAddress = formData.get("address") as string;

        if (!customerAddress.trim()) {
            toast({
                title: "Adresse requise",
                description: "Veuillez indiquer votre adresse ou numéro de table.",
                variant: "destructive",
            });
            return;
        }
        
        const customerInfo = customerName || `Client anonyme`;
        
        const orderData: Omit<Order, 'id' | 'createdAt'> = {
            establishmentId: establishment.id,
            items: cart.map(item => ({ 
                productId: item.product.id,
                name: item.product.name,
                quantity: item.quantity,
                price: item.product.price
            })),
            total: totalPrice,
            status: "En attente",
            paymentMethod: paymentMethod,
            customer: customerInfo,
            phone: customerPhone,
            address: customerAddress,
        };

        try {
            const ordersRef = collection(db, "establishments", establishment.id, "orders");
            await addDoc(ordersRef, {
                ...orderData,
                createdAt: serverTimestamp(),
            });

            toast({
                title: "Commande confirmée !",
                description: "Votre commande a été envoyée avec succès.",
            });

            setCart([]);
            setIsSheetOpen(false);
            formRef.current?.reset();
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
    const totalPrice = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);


    if (loading) {
        return (
             <div className="min-h-screen bg-background">
                <header className="bg-card shadow-sm sticky top-0 z-40">
                    <div className="container mx-auto px-4 py-4 flex flex-col items-center text-center">
                        <Skeleton className="w-20 h-20 rounded-full mb-4" />
                        <Skeleton className="h-9 w-48 mb-2" />
                        <Skeleton className="h-4 w-64" />
                    </div>
                </header>
                <main className="container mx-auto p-4 pb-24">
                    <div className="flex flex-wrap gap-2 mb-6">
                        <Skeleton className="h-8 w-20" />
                        <Skeleton className="h-8 w-24" />
                        <Skeleton className="h-8 w-28" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <Skeleton className="h-72 w-full" />
                        <Skeleton className="h-72 w-full" />
                        <Skeleton className="h-72 w-full" />
                    </div>
                </main>
            </div>
        )
    }

    if (!establishment) {
        return (
            <div className="flex items-center justify-center min-h-screen text-center p-4 bg-background">
                <div>
                    <h1 className="text-2xl font-bold mb-2">Oups ! Établissement introuvable.</h1>
                    <p className="text-muted-foreground">Le lien est peut-être incorrect ou l'établissement n'existe plus. <br/>Veuillez vérifier auprès du commerçant.</p>
                </div>
            </div>
        );
    }
    
    const sortedCategories = [...categories].sort((a, b) => (a.createdAt?.toMillis() || 0) - (b.createdAt?.toMillis() || 0));

    return (
        <div className="min-h-screen bg-background">
            <header className="bg-card shadow-sm sticky top-0 z-40">
                <div className="container mx-auto px-4 py-4 flex flex-col items-center text-center">
                    {establishment.logoUrl ? (
                         <Image src={establishment.logoUrl} alt={`Logo de ${establishment.name}`} width={80} height={80} className="rounded-full object-cover mb-4" />
                    ): (
                        <div className="mb-2 p-4 rounded-full bg-muted">
                           <Logo className="h-10 w-auto" />
                        </div>
                    )}
                    <h1 className="text-2xl sm:text-3xl font-bold text-primary">{establishment.name}</h1>
                    <p className="text-muted-foreground mt-1 max-w-2xl text-sm sm:text-base">{establishment.description}</p>
                    {establishment.whatsappNumber && (
                        <Button variant="outline" size="sm" asChild className="mt-4">
                            <Link href={`https://wa.me/${establishment.whatsappNumber.replace(/\s+/g, '')}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2">
                                <WhatsAppIcon className="h-5 w-5 text-green-600" />
                                Contacter sur WhatsApp
                            </Link>
                        </Button>
                    )}
                </div>
            </header>

            <main className="container mx-auto p-4 pb-32">
                 <div className="mb-6 space-y-4">
                     <div className="flex flex-wrap gap-2">
                        <Button
                            variant={selectedCategory === 'all' ? 'default' : 'outline'}
                            onClick={() => setSelectedCategory('all')}
                            size="sm"
                         >
                             Tous
                         </Button>
                         {sortedCategories.map(category => (
                            <Button
                                key={category.id}
                                variant={selectedCategory === category.id ? 'default' : 'outline'}
                                onClick={() => setSelectedCategory(category.id)}
                                size="sm"
                            >
                                {category.name}
                            </Button>
                         ))}
                     </div>
                </div>

                {filteredProducts.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredProducts.map(product => (
                            <Card key={product.id} className={cn("overflow-hidden flex flex-col", !product.isAvailable && "bg-muted/50")}>
                                {product.imageUrl && (
                                    <div className="relative w-full aspect-video">
                                        <Image 
                                            src={product.imageUrl} 
                                            alt={product.name} 
                                            fill
                                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                            className={cn("object-cover", !product.isAvailable && "filter grayscale")} 
                                        />
                                         {!product.isAvailable && (
                                            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                                                <span className="text-white font-bold text-lg bg-destructive px-3 py-1 rounded-md">EN RUPTURE</span>
                                            </div>
                                        )}
                                    </div>
                                )}
                                <div className="p-4 flex-grow flex flex-col">
                                    <div className="flex-grow">
                                        <h3 className={cn("font-bold text-lg", !product.isAvailable && "text-muted-foreground")}>{product.name}</h3>
                                        <p className="text-sm text-muted-foreground mt-1">{product.description}</p>
                                    </div>
                                    <div className="flex justify-between items-center mt-4">
                                        <p className={cn("font-semibold text-lg", !product.isAvailable && "text-muted-foreground")}>{product.price.toLocaleString('fr-FR')} FCFA</p>
                                        <Button onClick={() => addToCart(product)} size="sm" disabled={!product.isAvailable}>
                                            <Plus className="mr-2 h-4 w-4" /> Ajouter
                                        </Button>
                                    </div>
                                </div>
                            </Card>
                        ))}
                    </div>
                ) : (
                    <div className="text-center text-muted-foreground py-12">
                        <p>Aucun produit à afficher pour cette sélection.</p>
                    </div>
                )}
            </main>
            
            {totalItems > 0 && (
                <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
                    <SheetTrigger asChild>
                        <footer className="fixed bottom-0 left-0 right-0 bg-primary text-primary-foreground p-4 shadow-lg cursor-pointer hover:bg-primary/90 transition-colors">
                            <div className="container mx-auto flex justify-between items-center">
                                <div className="flex items-center gap-2">
                                  <ShoppingCart />
                                  <span>{totalItems} article{totalItems > 1 ? 's' : ''}</span>
                                </div>
                                <div className="font-bold">{totalPrice.toLocaleString('fr-FR')} FCFA</div>
                            </div>
                        </footer>
                    </SheetTrigger>
                    <SheetContent className="flex flex-col w-full sm:max-w-lg">
                        <SheetHeader>
                            <SheetTitle>Valider ma commande</SheetTitle>
                        </SheetHeader>
                        <div className="flex-grow overflow-y-auto pr-6 -mr-6">
                            <form ref={formRef} id="order-form" onSubmit={handleOrderSubmit} className="space-y-6 my-4">
                                <div className="space-y-4">
                                    {cart.map(item => (
                                         <div key={item.product.id} className="flex items-start justify-between gap-4">
                                            <div className="flex-grow">
                                                <p className="font-medium leading-tight">{item.product.name}</p>
                                                <p className="text-sm text-muted-foreground">{item.product.price.toLocaleString('fr-FR')} FCFA</p>
                                            </div>
                                            <div className="flex items-center gap-2 flex-shrink-0">
                                                <Button variant="outline" size="icon" className="h-8 w-8" type="button" onClick={() => removeFromCart(item.product.id)}><Minus className="h-4 w-4" /></Button>
                                                <span className="w-5 text-center font-medium">{item.quantity}</span>
                                                <Button variant="outline" size="icon" className="h-8 w-8" type="button" onClick={() => addToCart(item.product)}><Plus className="h-4 w-4" /></Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            
                                <Separator />
                                
                                <div className="space-y-4">
                                    <h3 className="text-base font-semibold">Vos informations</h3>
                                    <div>
                                        <Label htmlFor="client-name">Nom (Optionnel)</Label>
                                        <Input id="client-name" name="client-name" type="text" placeholder="John Doe" className="mt-1" />
                                    </div>
                                    <div>
                                        <Label htmlFor="phone-number">Téléphone (Optionnel)</Label>
                                        <Input id="phone-number" name="phone-number" type="tel" placeholder="0701020304" className="mt-1" />
                                    </div>
                                    <div>
                                        <Label htmlFor="address">Adresse / N° de table (Obligatoire)</Label>
                                        <Textarea id="address" name="address" placeholder="Ex: Table 5 ou votre adresse de livraison" className="mt-1" required />
                                    </div>
                                </div>

                                <Separator />

                                <div>
                                    <h3 className="text-base font-semibold">Mode de paiement</h3>
                                    <RadioGroup defaultValue="espece" onValueChange={setPaymentMethod} name="paymentMethod" className="mt-2 space-y-2">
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
                        <SheetFooter className="mt-auto pt-4 border-t bg-background">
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
             {establishment && <Chatbot establishment={establishment} />}
        </div>
    );
}
