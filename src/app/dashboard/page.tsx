
"use client";

import { useState } from "react";
import {
  Badge,
} from "@/components/ui/badge";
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
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
  DropdownMenuPortal,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Store, Truck, CheckCircle, Clock, XCircle } from "lucide-react";

type OrderStatus = "Livré" | "En attente" | "Annulé";

type Order = { 
  id: string; 
  customer: string; 
  date: string; 
  status: OrderStatus;
  type: "Livraison" | "Sur place"; 
  total: string;
};

const initialOrders: Order[] = [
  { id: "CMD001", customer: "Kouassi Jean", date: "2023-11-23", status: "Livré", type: "Livraison", total: "15,000 FCFA" },
  { id: "CMD002", customer: "Table 5", date: "2023-11-24", status: "En attente", type: "Sur place", total: "8,500 FCFA" },
  { id: "CMD003", customer: "Fatima Diallo", date: "2023-11-24", status: "Annulé", type: "Livraison", total: "12,000 FCFA" },
  { id: "CMD004", customer: "Table 2", date: "2023-11-25", status: "Livré", type: "Sur place", total: "25,000 FCFA" },
  { id: "CMD005", customer: "Adama Traoré", date: "2023-11-26", status: "En attente", type: "Livraison", total: "5,500 FCFA" },
];

export default function DashboardOrdersPage() {
  const [orders, setOrders] = useState<Order[]>(initialOrders);

  const handleStatusChange = (orderId: string, newStatus: OrderStatus) => {
    setOrders(prevOrders => 
      prevOrders.map(order => 
        order.id === orderId ? { ...order, status: newStatus } : order
      )
    );
  };

  const renderOrders = (filteredOrders: Order[]) => (
     <TableBody>
      {filteredOrders.map((order) => (
        <TableRow key={order.id}>
          <TableCell>
            <div className="font-medium">{order.customer}</div>
            <div className="hidden text-sm text-muted-foreground md:inline">{order.id}</div>
          </TableCell>
          <TableCell className="hidden sm:table-cell">
            <div className="flex items-center gap-2">
              {order.type === 'Livraison' ? <Truck className="h-4 w-4 text-muted-foreground" /> : <Store className="h-4 w-4 text-muted-foreground" />}
              {order.type}
            </div>
          </TableCell>
          <TableCell className="hidden sm:table-cell">
            <Badge variant={
              order.status === "Livré" ? "default" :
              order.status === "En attente" ? "secondary" :
              "destructive"}
              className={order.status === "Livré" ? "bg-primary/80" : ""}
            >
              {order.status}
            </Badge>
          </TableCell>
          <TableCell className="hidden md:table-cell">{order.date}</TableCell>
          <TableCell className="text-right">{order.total}</TableCell>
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
                <DropdownMenuItem>Voir les détails</DropdownMenuItem>
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger>Changer le statut</DropdownMenuSubTrigger>
                  <DropdownMenuPortal>
                      <DropdownMenuSubContent>
                          <DropdownMenuItem onClick={() => handleStatusChange(order.id, 'En attente')}>
                              <Clock className="mr-2 h-4 w-4" />
                              En attente
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleStatusChange(order.id, 'Livré')}>
                              <CheckCircle className="mr-2 h-4 w-4" />
                              Livré
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleStatusChange(order.id, 'Annulé')} className="text-destructive">
                              <XCircle className="mr-2 h-4 w-4" />
                              Annulé
                          </DropdownMenuItem>
                      </DropdownMenuSubContent>
                  </DropdownMenuPortal>
                </DropdownMenuSub>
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
        <TableHead>Client / Table</TableHead>
        <TableHead className="hidden sm:table-cell">Type</TableHead>
        <TableHead className="hidden sm:table-cell">Status</TableHead>
        <TableHead className="hidden md:table-cell">Date</TableHead>
        <TableHead className="text-right">Montant</TableHead>
        <TableHead><span className="sr-only">Actions</span></TableHead>
      </TableRow>
    </TableHeader>
  );

  return (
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
  );
}
