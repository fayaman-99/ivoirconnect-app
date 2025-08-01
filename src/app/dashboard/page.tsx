
"use client"

import { useState, useEffect, useMemo } from "react"
import { useAuth } from "@/lib/auth"
import { getOrders, Order } from "@/lib/database"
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
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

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
    if (timestamp.seconds) {
        const date = new Date(timestamp.seconds * 1000);
        return date.toLocaleString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }
    return String(timestamp);
}

export default function Dashboard() {
  const { user } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<OrderStatus | "all">("all")
  
  const fetchOrders = async () => {
      if (!user) return;
      setIsLoading(true);
      setError(null);
      try {
        const userOrders = await getOrders(user.uid);
        setOrders(userOrders);
      } catch (err) {
        console.error("Erreur lors de la récupération des commandes:", err);
        setError("Impossible de charger les commandes.");
      } finally {
        setIsLoading(false);
      }
  };


  useEffect(() => {
    fetchOrders();
  }, [user]);

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    if (!user) return;
    
    // Optimistic UI update
    const originalOrders = [...orders];
    setOrders(prevOrders => 
        prevOrders.map(o => o.id === orderId ? { ...o, status: newStatus } : o)
    );

    const result = await updateOrderStatusAction(orderId, newStatus, user.uid);

    if (result.error) {
        setError(result.error);
        setOrders(originalOrders); // Revert on error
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
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl">Commandes</h1>
        <div className="flex items-center gap-2">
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
              {filter === 'all' ? "Vous n'avez pas encore de commandes" : `Aucune commande avec le statut "${statusTranslations[filter]}"`}
            </h3>
            <p className="text-sm text-muted-foreground">
              Les nouvelles commandes apparaîtront ici.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border shadow-sm mt-4">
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
                        <TableCell>
                            <div className="font-medium">{order.customerName || "N/A"}</div>
                            <div className="text-sm text-muted-foreground">{order.deliveryInfo}</div>
                            <div className="text-sm text-muted-foreground">{order.customerPhone || ""}</div>
                        </TableCell>
                         <TableCell>
                            <ul className="space-y-1">
                                {order.items.map(item => (
                                    <li key={item.productId} className="text-sm text-muted-foreground">
                                       {item.quantity}x {item.name}
                                    </li>
                                ))}
                            </ul>
                        </TableCell>
                        <TableCell className="text-right font-medium">{order.total} FCFA</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{formatTimestamp(order.createdAt)}</TableCell>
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
      )}
    </>
  )
}
