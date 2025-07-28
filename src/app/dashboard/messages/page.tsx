
"use client";

import { useState, useEffect, FormEvent } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { collection, query, where, onSnapshot, orderBy, Timestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, User as UserIcon, MessageSquare as MessageSquareIcon, Trash2 } from "lucide-react";
import { onNewMessage, sendMessage, markSessionAsRead } from '@/app/menu/[id]/chat-service';
import { deleteChatSession } from '@/lib/database';
import type { ChatSession, ChatMessage } from '@/app/menu/[id]/types';
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

export default function DashboardMessagesPage() {
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
    const [selectedSession, setSelectedSession] = useState<ChatSession | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [newMessage, setNewMessage] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { toast } = useToast();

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

        setLoading(true);
        setError(null);
        const chatsRef = collection(db, "chats");
        
        const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const twentyFourHoursAgoTimestamp = Timestamp.fromDate(twentyFourHoursAgo);

        const q = query(
            chatsRef, 
            where("establishmentId", "==", currentUser.uid),
            where("createdAt", ">=", twentyFourHoursAgoTimestamp),
            where("isDeleted", "!=", true) // Exclude deleted chats
            // Removed orderBy("createdAt", "desc") to avoid needing a composite index immediately.
            // The user must create the index in the Firebase console.
        );
        
        const unsubscribeSessions = onSnapshot(q, (snapshot) => {
            const sessions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatSession))
                .sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0)); // Manual sort
            setChatSessions(sessions);
            setLoading(false);
        }, (err: any) => {
            console.error("Error fetching chat sessions:", err);
            let description = "Une erreur est survenue lors du chargement des conversations.";
            // This specific error code often means a composite index is required.
            if (err.code === 'failed-precondition' && err.message.includes('index')) {
                const errorMessage = `La base de données nécessite un index. Si vous venez de le créer, veuillez patienter quelques minutes. Sinon, veuillez suivre le lien dans la console du navigateur (F12) pour créer l'index manquant, puis actualisez la page.`;
                setError(errorMessage);
                toast({
                    title: "Action requise (ou un peu de patience)",
                    description: "La base de données nécessite un index. Si vous venez de le créer, attendez quelques minutes. Sinon, consultez la console du navigateur (F12) pour obtenir le lien de création.",
                    variant: "destructive",
                    duration: 20000 // Keep the toast longer
                });
            } else {
                 setError(description);
            }
            setLoading(false);
        });

        return () => unsubscribeSessions();
    }, [currentUser, toast]);

    useEffect(() => {
        if (!selectedSession?.id) {
            setMessages([]);
            return;
        };

        markSessionAsRead(selectedSession.id);

        const unsubscribeMessages = onNewMessage(selectedSession.id, (newMessages) => {
            setMessages(newMessages);
        });

        return () => unsubscribeMessages();
    }, [selectedSession]);
    
    const handleSendMessage = async (e: FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !selectedSession || !currentUser) return;
        await sendMessage(selectedSession.id, currentUser.uid, newMessage, currentUser.uid);
        setNewMessage("");
    };

    const handleDeleteConversation = async (sessionId: string) => {
        try {
            await deleteChatSession(sessionId);
            if (selectedSession?.id === sessionId) {
                setSelectedSession(null);
            }
            toast({
                title: "Conversation archivée",
                description: "La conversation a été archivée et masquée de la liste.",
            });
        } catch (error) {
            console.error("Error deleting chat session:", error);
            toast({
                title: "Erreur",
                description: "Impossible d'archiver la conversation.",
                variant: "destructive",
            });
        }
    };
    
    const getCustomerDisplayName = (session: ChatSession) => {
        if (session.customerId) {
            return `Client ${session.customerId.substring(0, 5)}...`;
        }
        return "Client Inconnu";
    }

    const ChatListSkeleton = () => (
        <div className="p-4 space-y-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
        </div>
    )

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-[calc(100vh-120px)]">
            <Card className="md:col-span-1 flex flex-col">
                <CardHeader>
                    <CardTitle>Conversations (-24h)</CardTitle>
                </CardHeader>
                <CardContent className="p-0 flex-grow">
                    <ScrollArea className="h-full">
                        {loading && <ChatListSkeleton />}
                        {!loading && error && (
                             <div className="text-center p-8 text-destructive">
                                <p className="font-semibold">Erreur</p>
                                <p className="text-sm">{error}</p>
                            </div>
                        )}
                        {!loading && !error && chatSessions.length === 0 && (
                            <div className="text-muted-foreground text-center p-8">
                                 <MessageSquareIcon className="mx-auto h-12 w-12 text-gray-300" />
                                <h3 className="mt-2 text-sm font-medium text-gray-900">Aucune conversation récente</h3>
                                <p className="mt-1 text-sm text-gray-500">Les conversations des dernières 24h apparaîtront ici.</p>
                            </div>
                        )}
                        {!loading && !error && (
                            <div className="p-4 space-y-2">
                                {chatSessions.map(session => (
                                    <div key={session.id} className="group relative">
                                        <button 
                                            onClick={() => setSelectedSession(session)}
                                            className={cn(
                                                "w-full text-left p-3 rounded-lg transition-colors flex items-start gap-3",
                                                selectedSession?.id === session.id ? "bg-primary/10 text-primary" : "hover:bg-muted"
                                            )}
                                        >
                                            {!session.isReadByEstablishment && (
                                                <span className="absolute top-3 right-3 h-3 w-3 rounded-full bg-accent"></span>
                                            )}
                                            <div className="p-2 bg-muted rounded-full">
                                                <UserIcon className="h-5 w-5 text-muted-foreground" />
                                            </div>
                                            <div className="flex-grow truncate">
                                                <p className="font-semibold">{getCustomerDisplayName(session)}</p>
                                                <p className="text-sm text-muted-foreground truncate">{session.lastMessage}</p>
                                            </div>
                                        </button>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button 
                                                    variant="ghost" 
                                                    size="icon" 
                                                    className="absolute bottom-2 right-2 h-7 w-7 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                                                >
                                                    <Trash2 className="h-4 w-4 text-destructive" />
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Archiver la conversation ?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        Cette action masquera la conversation de votre liste. Elle ne sera pas supprimée définitivement.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Annuler</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDeleteConversation(session.id)} className="bg-destructive hover:bg-destructive/90">Archiver</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                ))}
                            </div>
                        )}
                    </ScrollArea>
                </CardContent>
            </Card>

            <Card className="md:col-span-2 flex flex-col">
                {selectedSession ? (
                    <>
                        <CardHeader className="border-b">
                             <CardTitle>{getCustomerDisplayName(selectedSession)}</CardTitle>
                        </CardHeader>
                        <CardContent className="flex-grow p-4 flex flex-col">
                            <ScrollArea className="flex-grow -mx-4">
                               <div className="px-4 space-y-4">
                                {messages.map((msg) => (
                                    <div key={msg.id} className={`flex ${msg.senderId === currentUser?.uid ? "justify-end" : "justify-start"}`}>
                                        <div className={`p-3 rounded-lg max-w-sm ${msg.senderId === currentUser?.uid ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                                            <p>{msg.text}</p>
                                        </div>
                                    </div>
                                ))}
                                </div>
                            </ScrollArea>
                            <form onSubmit={handleSendMessage} className="mt-4 flex gap-2">
                                <Input 
                                    value={newMessage} 
                                    onChange={(e) => setNewMessage(e.target.value)}
                                    placeholder="Répondre au client..."
                                />
                                <Button type="submit" size="icon">
                                    <Send className="h-4 w-4" />
                                </Button>
                            </form>
                        </CardContent>
                    </>
                ) : (
                    <div className="flex items-center justify-center h-full">
                         <div className="text-center">
                            <MessageSquareIcon className="mx-auto h-12 w-12 text-gray-300" />
                            <h3 className="mt-2 text-sm font-medium text-gray-900">Sélectionnez une conversation</h3>
                            <p className="mt-1 text-sm text-gray-500">Choisissez une conversation dans la liste pour voir les messages.</p>
                        </div>
                    </div>
                )}
            </Card>
        </div>
    );
}
