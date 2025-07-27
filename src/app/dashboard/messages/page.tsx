
"use client";

import { useState, useEffect, FormEvent } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { collection, query, where, onSnapshot, orderBy } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, User as UserIcon } from "lucide-react";
import { onNewMessage, sendMessage } from '@/app/menu/[id]/chat-service';
import type { ChatSession, ChatMessage } from '@/app/menu/[id]/types';
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export default function DashboardMessagesPage() {
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
    const [selectedSession, setSelectedSession] = useState<ChatSession | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [newMessage, setNewMessage] = useState("");
    const [loading, setLoading] = useState(true);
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
        const chatsRef = collection(db, "chats");
        const q = query(chatsRef, where("establishmentId", "==", currentUser.uid), orderBy("createdAt", "desc"));
        
        const unsubscribeSessions = onSnapshot(q, (snapshot) => {
            const sessions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatSession));
            setChatSessions(sessions);
            setLoading(false);
        }, (error: any) => {
            console.error("Error fetching chat sessions:", error);
            let description = "Une erreur est survenue lors du chargement des conversations.";
            if (error.code === 'failed-precondition' && error.message.includes('index')) {
                description = "La requête nécessite un index Firestore. Veuillez consulter la console du navigateur, suivre le lien fourni pour créer l'index, puis actualiser la page.";
            }
            toast({
                title: "Erreur de chargement",
                description: description,
                variant: "destructive",
                duration: 15000
            });
            setLoading(false);
        });

        return () => unsubscribeSessions();
    }, [currentUser, toast]);

    useEffect(() => {
        if (!selectedSession?.id) {
            setMessages([]);
            return;
        };

        const unsubscribeMessages = onNewMessage(selectedSession.id, (newMessages) => {
            setMessages(newMessages);
        });

        return () => unsubscribeMessages();
    }, [selectedSession]);
    
    const handleSendMessage = async (e: FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !selectedSession || !currentUser) return;
        await sendMessage(selectedSession.id, currentUser.uid, newMessage);
        setNewMessage("");
    };

    const ChatListSkeleton = () => (
        <div className="space-y-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
        </div>
    )

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-[calc(100vh-120px)]">
            <Card className="md:col-span-1 flex flex-col">
                <CardHeader>
                    <CardTitle>Conversations</CardTitle>
                </CardHeader>
                <CardContent className="p-0 flex-grow">
                    <ScrollArea className="h-full">
                        <div className="p-4 space-y-2">
                            {loading && <ChatListSkeleton />}
                            {!loading && chatSessions.length === 0 && (
                                <p className="text-muted-foreground text-center p-8">Aucune conversation.</p>
                            )}
                            {chatSessions.map(session => (
                                <button 
                                    key={session.id}
                                    onClick={() => setSelectedSession(session)}
                                    className={cn(
                                        "w-full text-left p-3 rounded-lg transition-colors flex items-start gap-3",
                                        selectedSession?.id === session.id ? "bg-accent text-accent-foreground" : "hover:bg-muted"
                                    )}
                                >
                                    <div className="p-2 bg-muted rounded-full">
                                        <UserIcon className="h-5 w-5 text-muted-foreground" />
                                    </div>
                                    <div className="flex-grow truncate">
                                        <p className="font-semibold">Client {session.customerId.substring(0, 5)}...</p>
                                        <p className="text-sm text-muted-foreground truncate">{session.lastMessage}</p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </ScrollArea>
                </CardContent>
            </Card>

            <Card className="md:col-span-2 flex flex-col">
                {selectedSession ? (
                    <>
                        <CardHeader className="border-b">
                            <CardTitle>Client {selectedSession.customerId.substring(0, 5)}...</CardTitle>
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
                        <p className="text-muted-foreground">Sélectionnez une conversation pour voir les messages.</p>
                    </div>
                )}
            </Card>
        </div>
    );
}
