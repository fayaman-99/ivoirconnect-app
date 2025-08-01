

"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/lib/auth"
import { getOrders, Order } from "@/lib/database"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

function formatTimestamp(timestamp: any) {
    if (!timestamp) return 'Date inconnue';
    // Firestore Timestamps peuvent être des objets { seconds, nanoseconds }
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
    // Gérer d'autres formats si nécessaire
    return String(timestamp);
}

export default function Dashboard() {
  const { user } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchOrders = async () => {
      if (!user) return

      setIsLoading(true)
      setError(null)
      try {
        const userOrders = await getOrders(user.uid)
        setOrders(userOrders)
      } catch (err) {
        console.error("Erreur lors de la récupération des commandes:", err)
        setError("Impossible de charger les commandes.")
      } finally {
        setIsLoading(false)
      }
    }

    fetchOrders()
  }, [user])

  if (isLoading) {
    return <p>Chargement des commandes...</p>
  }
  
  if (error) {
     return <p className="text-destructive">{error}</p>
  }

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">Commandes</h1>
      </div>
      {orders.length === 0 ? (
        <div
          className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm"
        >
          <div className="flex flex-col items-center gap-1 text-center">
            <h3 className="text-2xl font-bold tracking-tight">
              Vous n'avez pas encore de commandes
            </h3>
            <p className="text-sm text-muted-foreground">
              Les nouvelles commandes apparaîtront ici.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {orders.map((order) => (
            <Card key={order.id}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">
                  {order.customerName || "Client"}
                </CardTitle>
                <Badge variant={order.status === 'pending' ? 'default' : 'outline'}>
                  {order.status}
                </Badge>
              </CardHeader>
              <CardContent>
                <div className="text-lg font-bold">{order.total} FCFA</div>
                <p className="text-xs text-muted-foreground">
                  {order.paymentMethod}
                </p>
                 <p className="text-sm font-semibold mt-2">{order.deliveryInfo}</p>
                 {order.customerPhone && <p className="text-xs text-muted-foreground">{order.customerPhone}</p>}
                
                <ul className="mt-4 space-y-1">
                    {order.items.map(item => (
                        <li key={item.productId} className="text-sm text-muted-foreground flex justify-between">
                           <span>{item.quantity}x {item.name}</span>
                           <span>{item.price * item.quantity} F</span>
                        </li>
                    ))}
                </ul>

              </CardContent>
              <CardFooter>
                 <p className="text-xs text-muted-foreground">
                    {formatTimestamp(order.createdAt)}
                </p>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </>
  )
}
