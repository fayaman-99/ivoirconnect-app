
"use client";

import { useState, useEffect, FormEvent, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetFooter } from "@/components/ui/sheet";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Minus, Plus, ShoppingCart, MessageSquare, Send, Search } from "lucide-react";
import { Logo } from "@/components/icons/logo";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import type { Establishment, Product, Category, CartItem, Order, ChatSession, ChatMessage } from "./types";
import { collection, addDoc, serverTimestamp, getDocs, query, where, orderBy, getDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Skeleton } from "@/components/ui/skeleton";
import { getAnonymousCustomerId, getChatSession, onNewMessage, sendMessage } from './chat-service';
import 'uuid';


export default function MenuPage() {
    const [establishment, setEstablishment] = useState<Establishment | null>(null);
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

    const [cart, setCart] = useState<CartItem[]>([]);
    const [paymentMethod, setPaymentMethod] = useState("espece");
    const { toast } = useToast();
    const [isSheetOpen, setIsSheetOpen] = useState(false);
    
    // Chat state
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [chatSession, setChatSession] = useState<ChatSession | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [newMessage, setNewMessage] = useState("");
    const [customerId, setCustomerId] = useState<string | null>(null);

    const params = useParams();
    const slug = params.id as string;

    useEffect(() => {
        const anonymousId = getAnonymousCustomerId();
        setCustomerId(anonymousId);
    }, []);

    useEffect(() => {
        if (!slug) return;
        
        const initChat = async (establishmentId: string) => {
            if (!customerId) return;
            const session = await getChatSession(establishmentId, customerId);
            setChatSession(session);
        };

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
                const establishmentData = establishmentDoc.data();
                const establishmentId = establishmentDoc.id;

                const productsRef = collection(db, "establishments", establishmentId, "products");
                const productsQuery = query(productsRef, orderBy("position"));
                const productsSnapshot = await getDocs(productsQuery);
                const fetchedProducts = productsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));

                const establishmentRef = doc(db, "establishments", establishmentId);
                const docSnap = await getDoc(establishmentRef);
                if (docSnap.exists() && docSnap.data().categories) {
                    const sortedCategories = docSnap.data().categories
                        .sort((a: any, b: any) => a.position - b.position);
                    setCategories(sortedCategories);
                } else {
                     const uniqueCategories = [...new Set(fetchedProducts.map(p => p.category))];
                     const categoryPositions = uniqueCategories.map((name, index) => ({ name, position: index }));
                     setCategories(categoryPositions);
                }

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
                await initChat(establishmentId);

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
        
    }, [slug, customerId]);

    // Listen for new messages
    useEffect(() => {
        if (!chatSession?.id) return;
        const unsubscribe = onNewMessage(chatSession.id, (newMessages) => {
            setMessages(newMessages);
        });
        return () => unsubscribe();
    }, [chatSession]);

    const filteredProducts = useMemo(() => {
        return products.filter(product => {
            const matchesCategory = selectedCategory ? product.category === selectedCategory : true;
            const matchesSearch = searchTerm ?
                product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                product.description.toLowerCase().includes(searchTerm.toLowerCase())
                : true;
            return matchesCategory && matchesSearch;
        });
    }, [products, searchTerm, selectedCategory]);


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
        
        const customerInfo = customerName || `Client ${customerId?.substring(0, 5)}`;
        
        const orderData: Partial<Order> = {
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
            createdAt: serverTimestamp(),
            customer: customerInfo,
            phone: customerPhone,
            address: customerAddress,
        };

        try {
            const ordersRef = collection(db, "establishments", establishment.id, "orders");
            await addDoc(ordersRef, orderData);

            toast({
                title: "Commande confirmée !",
                description: "Votre commande a été envoyée avec succès.",
            });

            setCart([]);
            setIsSheetOpen(false);
            e.currentTarget.reset();
        } catch (error) {
            console.error("Error writing document: ", error);
            toast({
                title: "Erreur",
                description: "Impossible de passer la commande. Veuillez réessayer.",
                variant: "destructive",
            });
        }
    };
    
    const handleSendMessage = async (e: FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !chatSession || !customerId) return;
        await sendMessage(chatSession.id, customerId, newMessage);
        setNewMessage("");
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
                    <Skeleton className="h-8 w-32 mb-4" />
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
            <div className="flex items-center justify-center min-h-screen text-center p-4">
                <div>
                    <h1 className="text-2xl font-bold mb-2">Oups! Établissement introuvable.</h1>
                    <p className="text-muted-foreground">Le lien est peut-être incorrect ou l'établissement n'existe plus. <br/>Veuillez vérifier auprès du commerçant.</p>
                </div>
            </div>
        );
    }

    const categoriesToDisplay = selectedCategory ? categories.filter(c => c.name === selectedCategory) : categories;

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
                </div>
            </header>

            <main className="container mx-auto p-4 pb-32">
                 <div className="mb-6 space-y-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input
                            type="search"
                            placeholder="Rechercher un produit..."
                            className="pl-10 w-full"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    {categories.length > 1 && (
                         <div className="flex flex-wrap gap-2">
                             <Button
                                variant={!selectedCategory ? 'default' : 'outline'}
                                onClick={() => setSelectedCategory(null)}
                                size="sm"
                             >
                                 Tous
                             </Button>
                             {categories.map(category => (
                                <Button
                                    key={category.name}
                                    variant={selectedCategory === category.name ? 'default' : 'outline'}
                                    onClick={() => setSelectedCategory(category.name)}
                                    size="sm"
                                >
                                    {category.name}
                                </Button>
                             ))}
                         </div>
                    )}
                </div>

                {categoriesToDisplay.length > 0 ? (
                    categoriesToDisplay.map(category => {
                        const productsInCategory = filteredProducts.filter(p => p.category === category.name);
                        if (productsInCategory.length === 0) return null;

                        return (
                            <div key={category.name} className="mb-8">
                                <h2 className="text-2xl font-bold text-primary mb-4">{category.name}</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {productsInCategory.map(product => (
                                        <Card key={product.id} className="overflow-hidden flex flex-col">
                                            {product.imageUrl && (
                                                <div className="relative w-full aspect-video">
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
                                                    <p className="font-semibold text-lg">{product.price.toLocaleString('fr-FR')} FCFA</p>
                                                    <Button onClick={() => addToCart(product)} size="sm">
                                                        <Plus className="mr-2 h-4 w-4" /> Ajouter
                                                    </Button>
                                                </div>
                                            </div>
                                        </Card>
                                    ))}
                                </div>
                            </div>
                        )
                    })
                ) : (
                    <div className="text-center text-muted-foreground py-12">
                        <p>Aucun produit n'a été ajouté pour le moment.</p>
                    </div>
                )}
                 {filteredProducts.length === 0 && products.length > 0 && (
                    <div className="text-center text-muted-foreground py-12">
                        <p>Aucun produit ne correspond à votre recherche ou à la catégorie sélectionnée.</p>
                    </div>
                )}
            </main>
            
            <div className="fixed bottom-24 right-4 z-50">
                <Sheet open={isChatOpen} onOpenChange={setIsChatOpen}>
                    <SheetTrigger asChild>
                        <Button variant="default" size="icon" className="rounded-full h-14 w-14 shadow-lg">
                           <MessageSquare className="h-7 w-7" />
                        </Button>
                    </SheetTrigger>
                    <SheetContent className="flex flex-col w-full sm:max-w-lg">
                        <SheetHeader>
                            <SheetTitle>Discuter avec {establishment.name}</SheetTitle>
                        </SheetHeader>
                        <div className="flex-grow overflow-y-auto pr-6 -mr-6 space-y-4 my-4">
                            {messages.map((msg) => (
                                <div key={msg.id} className={`flex ${msg.senderId === customerId ? "justify-end" : "justify-start"}`}>
                                    <div className={`p-3 rounded-lg max-w-xs ${msg.senderId === customerId ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                                        <p>{msg.text}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <SheetFooter className="mt-auto pt-4 border-t bg-background">
                            <form onSubmit={handleSendMessage} className="flex gap-2 w-full">
                                <Input 
                                    value={newMessage}
                                    onChange={(e) => setNewMessage(e.target.value)}
                                    placeholder="Posez votre question..."
                                />
                                <Button type="submit" size="icon">
                                    <Send className="h-4 w-4" />
                                </Button>
                            </form>
                        </SheetFooter>
                    </SheetContent>
                </Sheet>
            </div>
            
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
                            <form id="order-form" onSubmit={handleOrderSubmit} className="space-y-6 my-4">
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
                                        <Label htmlFor="address">Adresse / N° de table (Optionnel)</Label>
                                        <Textarea id="address" name="address" placeholder="Ex: Table 5 ou votre adresse de livraison" className="mt-1" />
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
        </div>
    );
}

    

    