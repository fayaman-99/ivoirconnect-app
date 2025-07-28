
"use client";

import { useState, useEffect } from "react";
import { collection, query, onSnapshot, orderBy, Timestamp, doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MoreHorizontal, CheckCircle, Clock, XCircle, Phone } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type RegistrationRequestStatus = "pending" | "contacted" | "approved" | "rejected";

type RegistrationRequest = {
  id: string;
  name: string;
  phone: string;
  businessType: string;
  submittedAt: Timestamp;
  status: RegistrationRequestStatus;
};

export default function DashboardRequestsPage() {
  const [requests, setRequests] = useState<RegistrationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const requestsRef = collection(db, "registrationRequests");
    const q = query(requestsRef, orderBy("submittedAt", "desc"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const requestsList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      } as RegistrationRequest));
      setRequests(requestsList);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching registration requests:", error);
      toast({
        title: "Erreur de chargement",
        description: "Impossible de récupérer les demandes d'inscription.",
        variant: "destructive"
      });
      setLoading(false);
    });

    return () => unsubscribe();
  }, [toast]);
  
  const handleStatusChange = async (requestId: string, newStatus: RegistrationRequestStatus) => {
    try {
        const requestRef = doc(db, "registrationRequests", requestId);
        await updateDoc(requestRef, { status: newStatus });
        toast({
            title: "Statut mis à jour",
            description: `La demande a été marquée comme "${getStatusText(newStatus)}".`
        });
    } catch(error) {
        console.error("Error updating status:", error);
        toast({
            title: "Erreur",
            description: "Impossible de mettre à jour le statut.",
            variant: "destructive"
        });
    }
  }

  const formatDate = (date: any) => {
    if (!date?.toDate) return 'Date inconnue';
    return date.toDate().toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };
  
  const getStatusBadgeVariant = (status: RegistrationRequestStatus) => {
    switch (status) {
        case 'pending':
            return 'secondary';
        case 'contacted':
            return 'default';
        case 'approved':
            return 'default'; // Will be styled with custom class
        case 'rejected':
            return 'destructive';
        default:
            return 'secondary';
    }
  }
  
  const getStatusText = (status: RegistrationRequestStatus) => {
    const texts = {
        pending: 'En attente',
        contacted: 'Contacté',
        approved: 'Approuvé',
        rejected: 'Rejeté',
    };
    return texts[status] || 'Inconnu';
  }

  const StatusDropdown = ({ request }: { request: RegistrationRequest }) => (
    <DropdownMenuContent>
      <DropdownMenuLabel>Changer le statut</DropdownMenuLabel>
      <DropdownMenuItem onClick={() => handleStatusChange(request.id, 'pending')}>
        <Clock className="mr-2 h-4 w-4" />
        En attente
      </DropdownMenuItem>
      <DropdownMenuItem onClick={() => handleStatusChange(request.id, 'contacted')}>
        <Phone className="mr-2 h-4 w-4" />
        Contacté
      </DropdownMenuItem>
      <DropdownMenuItem onClick={() => handleStatusChange(request.id, 'approved')}>
        <CheckCircle className="mr-2 h-4 w-4" />
        Approuvé
      </DropdownMenuItem>
      <DropdownMenuItem onClick={() => handleStatusChange(request.id, 'rejected')} className="text-destructive">
        <XCircle className="mr-2 h-4 w-4" />
        Rejeté
      </DropdownMenuItem>
    </DropdownMenuContent>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Demandes d'inscription</CardTitle>
        <CardDescription>
          Voici les commerçants qui ont manifesté leur intérêt pour rejoindre la plateforme.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Nom</TableHead>
              <TableHead>Téléphone</TableHead>
              <TableHead>Type de commerce</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-28" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-40" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : requests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  Aucune demande pour le moment.
                </TableCell>
              </TableRow>
            ) : (
              requests.map((request) => (
                <TableRow key={request.id}>
                  <TableCell className="text-muted-foreground text-xs">{formatDate(request.submittedAt)}</TableCell>
                  <TableCell className="font-medium">{request.name}</TableCell>
                  <TableCell>{request.phone}</TableCell>
                  <TableCell>{request.businessType}</TableCell>
                  <TableCell>
                     <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Badge variant={getStatusBadgeVariant(request.status)}
                            className={`cursor-pointer ${request.status === 'approved' ? 'bg-green-600 hover:bg-green-600/80 text-white' : ''}`}
                            >
                                {getStatusText(request.status)}
                            </Badge>
                        </DropdownMenuTrigger>
                        <StatusDropdown request={request} />
                    </DropdownMenu>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">Actions</span>
                        </Button>
                      </DropdownMenuTrigger>
                       <StatusDropdown request={request} />
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
