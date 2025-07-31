
"use client";

import { useState, useEffect, useRef } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, query, where, onSnapshot, orderBy, doc, updateDoc, collectionGroup, getDocs } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Send, Archive, User as UserIcon } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import type { ChatSession, ChatMessage } from '@/types';

export default function DashboardMessagesPage() {
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [sessions, setSessions] = useState<ChatSession[]>([]);
    const [activeSession, setActiveSession] = useState<ChatSession | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [loadingSessions, setLoadingSessions] = useState(true);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [isSending, setIsSending] = useState(false);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const { toast } = useToast();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, user => {
            setCurrentUser(user);
        });
        return () => unsubscribe();
    }, []);

    useEffect(() => {
        if (!currentUser) return;
        setLoadingSessions(true);
        const q = query(
            collection(db, "chats"),
            where("establishmentId", "==", currentUser.uid),
            orderBy("lastMessageAt", "desc")
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const sessionList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatSession));
            setSessions(sessionList);
            setLoadingSessions(false);
        }, err => {
            console.error(err);
            setLoadingSessions(false);
        });

        return () => unsubscribe();
    }, [currentUser]);

    useEffect(() => {
        if (!activeSession) return;
        setLoadingMessages(true);
        const messagesRef = collection(db, "chats", activeSession.id, "messages");
        const q = query(messagesRef, orderBy("timestamp", "asc"));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const messageList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatMessage));
            setMessages(messageList);
            setLoadingMessages(false);
        });

        return () => unsubscribe();
    }, [activeSession]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !activeSession || !currentUser || isSending) return;

        setIsSending(true);
        const chatRef = doc(db, 'chats', activeSession.id);
        const messagesRef = collection(chatRef, 'messages');
        
        try {
            await addDoc(messagesRef, {
                text: newMessage.trim(),
                isUser: false,
                timestamp: new Date(),
            });
            await updateDoc(chatRef, {
                lastMessage: newMessage.trim(),
                lastMessageAt: new Date(),
                isArchived: false, // Re-open chat on reply
            });
            setNewMessage('');
        } catch (error) {
            console.error('Error sending message:', error);
            toast({
                variant: 'destructive',
                title: 'Erreur',
                description: "L'envoi du message a échoué.",
            });
        } finally {
            setIsSending(false);
        }
    };
    
    const handleArchiveSession = async (sessionId: string) => {
        try {
            const sessionRef = doc(db, 'chats', sessionId);
            await updateDoc(sessionRef, { isArchived: true });
            if(activeSession?.id === sessionId) {
                setActiveSession(null);
            }
            toast({
                title: 'Conversation archivée',
                description: 'La conversation a été déplacée vers les archives.',
            });
        } catch(error) {
            console.error('Error archiving session:', error)
             toast({
                variant: 'destructive',
                title: 'Erreur',
                description: 'Impossible de supprimer la conversation.',
            });
        }
    }


    const formatDate = (date: any) => {
      if (!date) return '';
      const d = date?.toDate ? date.toDate() : new Date(date);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <Card className="h-[calc(100vh-10rem)]">
            <CardContent className="p-0 h-full">
                <div className="grid grid-cols-1 md:grid-cols-3 h-full">
                    <div className="md:col-span-1 border-r h-full flex flex-col">
                        <div className="p-4 border-b">
                            <h2 className="text-xl font-bold">Messages</h2>
                        </div>
                        <ScrollArea className="flex-1">
                            {loadingSessions ? (
                                <div className="p-4 space-y-4">
                                    <Skeleton className="h-16 w-full" />
                                    <Skeleton className="h-16 w-full" />
                                    <Skeleton className="h-16 w-full" />
                                </div>
                            ) : (
                            sessions.filter(s => !s.isArchived).map(session => (
                                <div
                                    key={session.id}
                                    className={cn(
                                        'p-4 cursor-pointer border-b flex items-start gap-4 hover:bg-muted/50',
                                        activeSession?.id === session.id && 'bg-muted'
                                    )}
                                    onClick={() => setActiveSession(session)}
                                >
                                    <Avatar>
                                       <AvatarFallback><UserIcon /></AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 overflow-hidden">
                                        <div className="flex justify-between items-center">
                                            <p className="font-semibold truncate">Client {session.customerId.substring(0, 6)}</p>
                                            <p className="text-xs text-muted-foreground">{formatDate(session.lastMessageAt)}</p>
                                        </div>
                                        <p className="text-sm text-muted-foreground truncate">{session.lastMessage}</p>
                                    </div>
                                    <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground" onClick={(e) => { e.stopPropagation(); handleArchiveSession(session.id)}}>
                                        <Archive className="h-4 w-4" />
                                    </Button>
                                </div>
                            ))
                            )}
                            {sessions.filter(s => !s.isArchived).length === 0 && !loadingSessions && (
                                <p className="p-4 text-center text-muted-foreground">Aucun message actif.</p>
                            )}
                        </ScrollArea>
                    </div>

                    <div className="md:col-span-2 h-full flex flex-col">
                        {activeSession ? (
                            <>
                                <div className="p-4 border-b flex items-center justify-between">
                                    <h3 className="font-semibold">Conversation avec Client {activeSession.customerId.substring(0, 6)}</h3>
                                </div>
                                <ScrollArea className="flex-1 p-4 bg-muted/20">
                                    <div className="space-y-4">
                                    {loadingMessages ? (
                                        <div className="flex justify-center items-center h-full">
                                            <p className="text-muted-foreground">Chargement des messages...</p>
                                        </div>
                                    ) : (
                                    messages.map(msg => (
                                        <div key={msg.id} className={cn("flex", msg.isUser ? "justify-end" : "justify-start")}>
                                            <div className={cn(
                                                "rounded-lg px-3 py-2 max-w-xs md:max-w-md",
                                                msg.isUser ? "bg-muted" : "bg-primary text-primary-foreground"
                                            )}>
                                                <p className="text-sm">{msg.text}</p>
                                                <p className="text-xs text-right mt-1 opacity-70">{formatDate(msg.timestamp)}</p>
                                            </div>
                                        </div>
                                    ))
                                    )}
                                    <div ref={messagesEndRef} />
                                    </div>
                                </ScrollArea>
                                <div className="p-4 border-t">
                                    <form onSubmit={handleSendMessage} className="relative">
                                        <Input
                                            value={newMessage}
                                            onChange={e => setNewMessage(e.target.value)}
                                            placeholder="Répondre au client..."
                                            className="pr-12"
                                            disabled={isSending}
                                        />
                                        <Button type="submit" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8" disabled={isSending}>
                                            <Send className="h-4 w-4" />
                                        </Button>
                                    </form>
                                </div>
                            </>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-full text-center p-4">
                                <MessageCircle className="h-16 w-16 text-muted-foreground mb-4" />
                                <h3 className="text-xl font-semibold">Sélectionnez une conversation</h3>
                                <p className="text-muted-foreground">Choisissez une conversation dans la liste pour afficher les messages.</p>
                            </div>
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

