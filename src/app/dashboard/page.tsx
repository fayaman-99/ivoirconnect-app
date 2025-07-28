
"use client";

import { useState, useEffect } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { collection, query, onSnapshot, doc, updateDoc, orderBy } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Store, Truck, CheckCircle, Clock, XCircle, ShoppingCart } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";


type OrderStatus = "En attente" | "Livré" | "Annulé";

type OrderItem = {
    productId: string;
    name: string;
    quantity: number;
    price: number;
};

type Order = { 
  id: string; 
  customer: string; 
  createdAt: any;
  status: OrderStatus;
  type: "Sur place" | "Livraison"; 
  total: number;
  items: OrderItem[];
  phone?: string;
  address?: string;
  paymentMethod?: string;
};

const statusConfig: Record<OrderStatus, { label: string; icon: React.FC<{className?: string}>; color: string }> = {
  "En attente": { label: "En attente", icon: Clock, color: "text-amber-600" },
  "Livré": { label: "Livré", icon: CheckCircle, color: "text-green-600" },
  "Annulé": { label: "Annulé", icon: XCircle, color: "text-red-600" },
};


export default function DashboardOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (!user) {
        setLoading(false);
      }
    });
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!currentUser) return;

    const ordersRef = collection(db, "establishments", currentUser.uid, "orders");
    const q = query(ordersRef, orderBy("createdAt", "desc"));

    const unsubscribeOrders = onSnapshot(q, (snapshot) => {
      const ordersList = snapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() // Convert Firestore Timestamp to Date
      } as Order));
      setOrders(ordersList);
      setLoading(false);
    }, (error) => {
        console.error("Error fetching orders:", error);
        setLoading(false);
    });

    return () => unsubscribeOrders();
  }, [currentUser]);


  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    if (!currentUser) return;
    const orderRef = doc(db, "establishments", currentUser.uid, "orders", orderId);
    await updateDoc(orderRef, { status: newStatus });
  };
  
  const formatDate = (date: any) => {
    if (!date) return 'Date inconnue';
    if (typeof date.toLocaleDateString !== 'function') return 'Date invalide';
    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  const renderOrderItems = (items: OrderItem[]) => {
    const displayLimit = 2;
    const itemsToShow = items.slice(0, displayLimit);
    const remainingCount = items.length - displayLimit;

    return (
        <div>
            {itemsToShow.map(item => (
                <div key={item.productId} className="text-xs">
                    <span className="font-semibold">{item.quantity}x</span> {item.name}
                </div>
            ))}
            {remainingCount > 0 && (
                <div className="text-xs text-muted-foreground mt-1">
                    et {remainingCount} autre{remainingCount > 1 ? 's' : ''} article{remainingCount > 1 ? 's' : ''}...
                </div>
            )}
        </div>
    );
};


  const renderOrders = (filteredOrders: Order[]) => (
     <TableBody>
      {filteredOrders.length === 0 && !loading && (
        <TableRow>
          <TableCell colSpan={6} className="text-center h-24">Aucune commande à afficher.</TableCell>
        </TableRow>
      )}
      {loading ? (
          Array.from({ length: 5 }).map((_, index) => (
            <TableRow key={index}>
              <TableCell><Skeleton className="h-5 w-24" /></TableCell>
              <TableCell className="hidden sm:table-cell"><Skeleton className="h-6 w-28" /></TableCell>
              <TableCell><Skeleton className="h-5 w-48" /></TableCell>
              <TableCell className="text-right hidden sm:table-cell"><Skeleton className="h-5 w-16 ml-auto" /></TableCell>
              <TableCell><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
            </TableRow>
          ))
      ) : filteredOrders.map((order) => (
        <TableRow key={order.id} className="align-top">
          <TableCell>
            <div className="font-medium">{order.customer}</div>
            <div className="text-xs text-muted-foreground mt-1">{formatDate(order.createdAt)}</div>
          </TableCell>
           <TableCell className="hidden sm:table-cell">
              <Select value={order.status} onValueChange={(newStatus: OrderStatus) => handleStatusChange(order.id, newStatus)}>
                <SelectTrigger className={cn("w-36 text-sm h-9", statusConfig[order.status]?.color)}>
                  <SelectValue placeholder="Changer le statut" />
                </SelectTrigger>
                <SelectContent>
                  {Object.keys(statusConfig).map(statusKey => {
                    const statusInfo = statusConfig[statusKey as OrderStatus];
                    const Icon = statusInfo.icon;
                    return (
                      <SelectItem key={statusKey} value={statusKey} className={statusInfo.color}>
                        <div className="flex items-center gap-2">
                           <Icon className="h-4 w-4" />
                           <span>{statusInfo.label}</span>
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </TableCell>
          <TableCell>{renderOrderItems(order.items)}</TableCell>
          <TableCell className="text-right hidden sm:table-cell">{order.total.toLocaleString('fr-FR')} FCFA</TableCell>
          <TableCell>
              <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button aria-haspopup="true" size="icon" variant="ghost">
                  <MoreHorizontal className="h-4 w-4" />
                  <span className="sr-only">Toggle menu</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => setSelectedOrder(order)}>Voir les détails</DropdownMenuItem>
                <DropdownMenuItem className="sm:hidden" onClick={(e) => e.preventDefault()}>
                  <div className="text-muted-foreground text-xs">Changer le statut :</div>
                </DropdownMenuItem>
                 <DropdownMenuItem className="sm:hidden" onClick={() => handleStatusChange(order.id, 'En attente')}>
                    <Clock className="mr-2 h-4 w-4 text-amber-600" />En attente
                </DropdownMenuItem>
                <DropdownMenuItem className="sm:hidden" onClick={() => handleStatusChange(order.id, 'Livré')}>
                    <CheckCircle className="mr-2 h-4 w-4 text-green-600" />Livré
                </DropdownMenuItem>
                <DropdownMenuItem className="sm:hidden text-destructive" onClick={() => handleStatusChange(order.id, 'Annulé')}>
                    <XCircle className="mr-2 h-4 w-4" />Annulé
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </TableCell>
        </TableRow>
      ))}
    </TableBody>
  );
  
  const tableHeader = (
    <TableHeader>
      <TableRow>
        <TableHead className="w-[150px]">Client & Date</TableHead>
        <TableHead className="hidden sm:table-cell w-[160px]">Status</TableHead>
        <TableHead>Détails de la commande</TableHead>
        <TableHead className="text-right hidden sm:table-cell w-[120px]">Montant</TableHead>
        <TableHead className="w-[50px]"><span className="sr-only">Actions</span></TableHead>
      </TableRow>
    </TableHeader>
  );

  return (
    <>
      <Tabs defaultValue="all">
        <div className="flex items-center">
          <TabsList>
            <TabsTrigger value="all">Tout</TabsTrigger>
            <TabsTrigger value="pending">En attente</TabsTrigger>
            <TabsTrigger value="delivered">Livré</TabsTrigger>
            <TabsTrigger value="cancelled" className="hidden sm:flex">Annulé</TabsTrigger>
          </TabsList>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Commandes</CardTitle>
            <CardDescription>
              Gérez les commandes de votre établissement.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TabsContent value="all">
              <Table>
                {tableHeader}
                {renderOrders(orders)}
              </Table>
            </TabsContent>
            <TabsContent value="pending">
              <Table>
                {tableHeader}
                {renderOrders(orders.filter(o => o.status === 'En attente'))}
              </Table>
            </TabsContent>
            <TabsContent value="delivered">
              <Table>
                {tableHeader}
                {renderOrders(orders.filter(o => o.status === 'Livré'))}
              </Table>
            </TabsContent>
            <TabsContent value="cancelled">
              <Table>
                {tableHeader}
                {renderOrders(orders.filter(o => o.status === 'Annulé'))}
              </Table>
            </TabsContent>
          </CardContent>
        </Card>
      </Tabs>
      
      {selectedOrder && (
        <Dialog open={!!selectedOrder} onOpenChange={(isOpen) => !isOpen && setSelectedOrder(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Détails de la commande</DialogTitle>
              <DialogDescription>
                Commande #{selectedOrder.id.substring(0, 6)}... &bull; {formatDate(selectedOrder.createdAt)}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-sm mb-2">Informations client</h3>
                <div className="text-sm text-muted-foreground space-y-1">
                  <p><span className="font-medium text-foreground">Client :</span> {selectedOrder.customer}</p>
                  <p><span className="font-medium text-foreground">Téléphone :</span> {selectedOrder.phone || 'Non fourni'}</p>
                  <p><span className="font-medium text-foreground">Adresse / Table :</span> {selectedOrder.address || 'Non fournie'}</p>
                  <p><span className="font-medium text-foreground">Paiement :</span> {selectedOrder.paymentMethod || 'Non spécifié'}</p>
                </div>
              </div>
              <Separator />
              <div>
                <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4" />
                  Panier
                </h3>
                <div className="space-y-2">
                  {selectedOrder.items.map((item) => (
                    <div key={item.productId} className="flex justify-between items-center text-sm">
                      <div>
                        <p className="font-medium">{item.name}</p>
                        <p className="text-muted-foreground">Quantité : {item.quantity}</p>
                      </div>
                      <p className="text-muted-foreground">{(item.price * item.quantity).toLocaleString('fr-FR')} FCFA</p>
                    </div>
                  ))}
                </div>
              </div>
              <Separator />
              <div className="flex justify-between font-bold text-lg">
                <span>Total</span>
                <span>{selectedOrder.total.toLocaleString('fr-FR')} FCFA</span>
              </div>
            </div>
            <DialogFooter>
              <Button variant="secondary" onClick={() => setSelectedOrder(null)}>Fermer</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

    