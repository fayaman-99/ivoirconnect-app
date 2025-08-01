
"use client"

import { useState, useEffect, useMemo, useRef } from "react"
import { useAuth } from "@/lib/auth"
import { Order } from "@/lib/interfaces"
import { updateOrderStatusAction } from "@/lib/actions"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { getFirestore, collection, query, onSnapshot, orderBy } from "firebase/firestore"
import { app } from "@/lib/firebase"
import { Card, CardContent } from "@/components/ui/card"

type OrderStatus = Order['status'];

const statusTranslations: Record<OrderStatus, string> = {
  pending: "En attente",
  completed: "Terminée",
  cancelled: "Annulée",
}

const statusColors: Record<OrderStatus, string> = {
    pending: "bg-yellow-500",
    completed: "bg-green-500",
    cancelled: "bg-red-500",
}

function formatTimestamp(timestamp: any) {
    if (!timestamp) return 'Date inconnue';
    try {
        const date = new Date(timestamp.seconds * 1000);
        if (isNaN(date.getTime())) return "Date invalide";
        return date.toLocaleString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch(e) {
        return "Date invalide";
    }
}

export default function Dashboard() {
  const { user } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<OrderStatus | "all">("all")
  const notificationSoundRef = useRef<HTMLAudioElement | null>(null);
  const initialLoadHandled = useRef(false);

  useEffect(() => {
    // Initialise l'objet Audio une seule fois côté client
    if (typeof window !== "undefined" && !notificationSoundRef.current) {
      notificationSoundRef.current = new Audio('/notification.mp3');
    }
  }, []);

  useEffect(() => {
    if (!user) {
        setIsLoading(false);
        return;
    }

    setIsLoading(true);
    const db = getFirestore(app);
    const ordersCol = collection(db, "establishments", user.uid, "orders");
    const q = query(ordersCol, orderBy("createdAt", "desc"));

    const unsubscribe = onSnapshot(q, 
        (snapshot) => {
            const userOrders = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
            
            // Jouer le son uniquement pour les nouvelles commandes après le chargement initial
            if (initialLoadHandled.current) {
                if (notificationSoundRef.current) {
                    notificationSoundRef.current.play().catch(e => console.error("Erreur lecture audio:", e));
                }
            } else {
                initialLoadHandled.current = true;
            }

            setOrders(userOrders);
            setIsLoading(false);
            setError(null);
        },
        (err) => {
            console.error("Erreur avec le listener de commandes:", err);
            setError("Impossible de charger les commandes en temps réel.");
            setIsLoading(false);
        }
    );

    return () => unsubscribe();
  }, [user]);

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    if (!user) return;
    
    const originalOrders = [...orders];
    setOrders(prevOrders => 
        prevOrders.map(o => o.id === orderId ? { ...o, status: newStatus } : o)
    );

    const result = await updateOrderStatusAction(orderId, newStatus, user.uid);

    if (result.error) {
        setError(result.error);
        setOrders(originalOrders); 
    }
  };
  
  const filteredOrders = useMemo(() => {
      if (filter === "all") return orders;
      return orders.filter(order => order.status === filter);
  }, [orders, filter]);


  if (isLoading) {
    return <p>Chargement des commandes...</p>
  }
  
  if (error) {
     return <p className="text-destructive">{error}</p>
  }

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-lg font-semibold md:text-2xl">Commandes</h1>
        <div className="flex items-center gap-2 flex-wrap">
            <Button variant={filter === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setFilter('all')}>Toutes</Button>
            <Button variant={filter === 'pending' ? 'default' : 'outline'} size="sm" onClick={() => setFilter('pending')}>En attente</Button>
            <Button variant={filter === 'completed' ? 'default' : 'outline'} size="sm" onClick={() => setFilter('completed')}>Terminées</Button>
            <Button variant={filter === 'cancelled' ? 'default' : 'outline'} size="sm" onClick={() => setFilter('cancelled')}>Annulées</Button>
        </div>
      </div>
      {filteredOrders.length === 0 ? (
        <div
          className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm mt-4 py-12"
        >
          <div className="flex flex-col items-center gap-1 text-center">
            <h3 className="text-2xl font-bold tracking-tight">
              {filter === 'all' ? "Vous n'avez pas encore de commandes" : `Aucune commande "${statusTranslations[filter]}"`}
            </h3>
            <p className="text-sm text-muted-foreground">
              Les nouvelles commandes apparaîtront ici en temps réel.
            </p>
          </div>
        </div>
      ) : (
        <>
        {/* --- Vue Mobile (Cartes) --- */}
        <div className="md:hidden mt-4 space-y-4">
            {filteredOrders.map(order => (
                <Card key={order.id}>
                    <CardContent className="p-4 space-y-3">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="font-bold">{order.customerName || "N/A"}</p>
                                <p className="text-sm text-muted-foreground">{order.deliveryInfo}</p>
                                <p className="text-sm text-muted-foreground">{order.customerPhone || ""}</p>
                                <p className="text-xs text-muted-foreground mt-1">{formatTimestamp(order.createdAt)}</p>
                            </div>
                            <div className="text-right">
                                <p className="font-bold text-lg">{order.total} FCFA</p>
                            </div>
                        </div>
                        
                        <div>
                             <p className="text-sm font-medium">Produits :</p>
                             <ul className="space-y-1 text-sm text-muted-foreground list-disc list-inside">
                                {order.items.map(item => (
                                    <li key={item.productId}>
                                       {item.quantity}x {item.name}
                                    </li>
                                ))}
                            </ul>
                        </div>

                         <Select value={order.status} onValueChange={(newStatus: OrderStatus) => handleStatusChange(order.id, newStatus)}>
                            <SelectTrigger>
                                <SelectValue>
                                    <div className="flex items-center gap-2">
                                        <span className={cn("h-2 w-2 rounded-full", statusColors[order.status])} />
                                        {statusTranslations[order.status]}
                                    </div>
                                </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                                {(Object.keys(statusTranslations) as OrderStatus[]).map(statusKey => (
                                    <SelectItem key={statusKey} value={statusKey}>
                                        {statusTranslations[statusKey]}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </CardContent>
                </Card>
            ))}
        </div>
        {/* --- Vue Desktop (Tableau) --- */}
        <div className="hidden md:block rounded-lg border shadow-sm mt-4 overflow-x-auto">
          <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Client</TableHead>
                    <TableHead>Produits</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Statut</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {filteredOrders.map(order => (
                    <TableRow key={order.id}>
                        <TableCell className="min-w-[200px]">
                            <div className="font-medium">{order.customerName || "N/A"}</div>
                            <div className="text-sm text-muted-foreground">{order.deliveryInfo}</div>
                            <div className="text-sm text-muted-foreground">{order.customerPhone || ""}</div>
                        </TableCell>
                         <TableCell className="min-w-[200px]">
                            <ul className="space-y-1">
                                {order.items.map(item => (
                                    <li key={item.productId} className="text-sm text-muted-foreground">
                                       {item.quantity}x {item.name}
                                    </li>
                                ))}
                            </ul>
                        </TableCell>
                        <TableCell className="text-right font-medium min-w-[100px]">{order.total} FCFA</TableCell>
                        <TableCell className="text-sm text-muted-foreground min-w-[150px]">{formatTimestamp(order.createdAt)}</TableCell>
                        <TableCell>
                           <Select value={order.status} onValueChange={(newStatus: OrderStatus) => handleStatusChange(order.id, newStatus)}>
                                <SelectTrigger className="w-40">
                                    <SelectValue>
                                        <div className="flex items-center gap-2">
                                            <span className={cn("h-2 w-2 rounded-full", statusColors[order.status])} />
                                            {statusTranslations[order.status]}
                                        </div>
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    {(Object.keys(statusTranslations) as OrderStatus[]).map(statusKey => (
                                        <SelectItem key={statusKey} value={statusKey}>
                                            {statusTranslations[statusKey]}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
          </Table>
        </div>
        </>
      )}
    </>
  )
}
