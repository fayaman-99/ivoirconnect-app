
"use client";

import { useState, useEffect } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { collection, query, where, onSnapshot, orderBy } from "firebase/firestore";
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
import { Button } from "@/components/ui/button";
import { ArchiveRestore } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { ChatSession } from "@/app/menu/[id]/types";
import { useToast } from "@/hooks/use-toast";
import { unarchiveChatSession } from "@/lib/database";

export default function ArchivesPage() {
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [archivedSessions, setArchivedSessions] = useState<ChatSession[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { toast } = useToast();

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
            setCurrentUser(user);
            if (!user) setLoading(false);
        });
        return () => unsubscribeAuth();
    }, []);

    useEffect(() => {
        if (!currentUser) return;

        setLoading(true);
        setError(null);
        const chatsRef = collection(db, "chats");
        
        const q = query(
            chatsRef,
            where("establishmentId", "==", currentUser.uid),
            where("isArchived", "==", true)
        );
        
        const unsubscribeSessions = onSnapshot(q, (snapshot) => {
            const sessions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatSession));
            // Sort client-side
            sessions.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
            setArchivedSessions(sessions);
            setLoading(false);
        }, (err: any) => {
            console.error("Error fetching archived sessions:", err);
             let description = "Une erreur est survenue lors du chargement des archives.";
             if (err.code === 'failed-precondition' && err.message.includes('index')) {
                description = `L'index de la base de données pour les archives est manquant ou en cours de création. Veuillez patienter quelques minutes ou créer l'index via le lien dans la console du navigateur si le problème persiste.`;
            }
            setError(description);
            setLoading(false);
        });

        return () => unsubscribeSessions();
    }, [currentUser]);

    const handleUnarchive = async (sessionId: string) => {
        try {
            await unarchiveChatSession(sessionId);
            toast({ title: "Conversation restaurée" });
        } catch (error: any) {
            toast({ title: "Erreur", description: error.message, variant: "destructive" });
        }
    };

    const getCustomerDisplayName = (session: ChatSession) => {
        if (session.customerId && typeof session.customerId === 'string') {
            return `Client ${session.customerId.substring(0, 5)}...`;
        }
        return "Client Inconnu";
    };

    const formatDate = (date: any) => {
        if (!date) return 'Date inconnue';
        if (date.toDate && typeof date.toDate === 'function') {
          return date.toDate().toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
        }
        return 'Date invalide';
      }

    const TableSkeleton = () => (
        Array.from({ length: 3 }).map((_, i) => (
            <TableRow key={i}>
                <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                <TableCell className="hidden sm:table-cell"><Skeleton className="h-5 w-full" /></TableCell>
                <TableCell className="hidden sm:table-cell"><Skeleton className="h-5 w-20" /></TableCell>
                <TableCell className="text-right"><div className="flex gap-2 justify-end"><Skeleton className="h-8 w-8" /></div></TableCell>
            </TableRow>
        ))
    );

    return (
        <Card>
            <CardHeader>
                <CardTitle>Conversations Archivées</CardTitle>
                <CardDescription>
                    Gérez les conversations que vous avez archivées. Vous pouvez les restaurer dans votre boîte de réception principale.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {error && (
                    <div className="text-center p-8 text-destructive">
                        <p className="font-semibold">Erreur de chargement</p>
                        <p className="text-sm">{error}</p>
                    </div>
                )}
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Client</TableHead>
                            <TableHead className="hidden sm:table-cell">Dernier Message</TableHead>
                            <TableHead className="hidden sm:table-cell">Date</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading && <TableSkeleton />}
                        {!loading && archivedSessions.length === 0 ? (
                             <TableRow>
                                <TableCell colSpan={4} className="text-center h-24">Aucune conversation archivée.</TableCell>
                            </TableRow>
                        ) : (
                            archivedSessions.map(session => (
                                <TableRow key={session.id}>
                                    <TableCell className="font-medium">{getCustomerDisplayName(session)}</TableCell>
                                    <TableCell className="hidden sm:table-cell text-muted-foreground truncate max-w-xs">{session.lastMessage}</TableCell>
                                    <TableCell className="hidden sm:table-cell text-muted-foreground">{formatDate(session.createdAt)}</TableCell>
                                    <TableCell className="text-right">
                                         <Button variant="ghost" size="icon" onClick={() => handleUnarchive(session.id)}>
                                            <ArchiveRestore className="h-4 w-4" />
                                            <span className="sr-only">Restaurer</span>
                                        </Button>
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
