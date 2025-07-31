
'use server';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc, serverTimestamp, doc, setDoc, onSnapshot, orderBy } from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import { chatWithBot } from '@/ai/flows/chat';
import type { ChatSession, Establishment, ChatMessage } from '@/types';


export function getAnonymousCustomerId(): string {
  if (typeof window === 'undefined') {
    return ''; // Should not happen if called correctly
  }
  let customerId = localStorage.getItem('anonymousCustomerId');
  if (!customerId) {
    customerId = uuidv4();
    localStorage.setItem('anonymousCustomerId', customerId);
  }
  return customerId;
}

export async function getChatSession(establishmentId: string, customerId: string): Promise<ChatSession> {
    const chatsRef = collection(db, 'chats');
    const q = query(chatsRef, where('establishmentId', '==', establishmentId), where('customerId', '==', customerId));

    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
        return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as ChatSession;
    } else {
        const newSessionRef = doc(chatsRef);
        const newSession: ChatSession = {
            id: newSessionRef.id,
            establishmentId,
            customerId,
            lastMessage: 'Conversation démarrée',
            lastMessageAt: serverTimestamp() as any,
            isArchived: false,
        };
        await setDoc(newSessionRef, newSession);
        return newSession;
    }
}


export async function sendMessage(chatSessionId: string, text: string, isUser: boolean, establishment: Establishment) {
    const messagesRef = collection(db, 'chats', chatSessionId, 'messages');
    
    // Add user message
    const userMessage = {
        text,
        isUser,
        timestamp: serverTimestamp(),
    };
    await addDoc(messagesRef, userMessage);

    // Update session last message
     await updateDoc(doc(db, 'chats', chatSessionId), {
        lastMessage: text,
        lastMessageAt: serverTimestamp(),
        isArchived: false,
    });
    
    // Get bot response if the message is from the user
    if (isUser) {
        try {
            const botResponse = await chatWithBot({
                message: text,
                chatHistory: [], // In a real app, you'd pass the recent history
                establishment,
            });

            const botMessage = {
                text: botResponse.response,
                isUser: false,
                isBot: true,
                timestamp: serverTimestamp(),
            };
            await addDoc(messagesRef, botMessage);
             await updateDoc(doc(db, 'chats', chatSessionId), {
                lastMessage: botResponse.response,
                lastMessageAt: serverTimestamp()
            });

        } catch (error) {
            console.error("Error getting bot response:", error);
            const errorMessage = {
                text: "Désolé, je rencontre un problème technique. Un agent humain vous répondra bientôt.",
                isUser: false,
                isBot: true,
                isError: true,
                timestamp: serverTimestamp(),
            };
            await addDoc(messagesRef, errorMessage);
        }
    }
}

export function onNewMessage(chatSessionId: string, callback: (messages: ChatMessage[]) => void) {
    const messagesRef = collection(db, 'chats', chatSessionId, 'messages');
    const q = query(messagesRef, orderBy('timestamp', 'asc'));

    return onSnapshot(q, (snapshot) => {
        const messages = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatMessage));
        callback(messages);
    });
}

async function updateDoc(ref: any, data: any) {
    return setDoc(ref, data, { merge: true });
}

