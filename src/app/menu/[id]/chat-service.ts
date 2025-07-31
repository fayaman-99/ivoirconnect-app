
'use client';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc, serverTimestamp, doc, setDoc, onSnapshot, orderBy, updateDoc as firebaseUpdateDoc } from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import type { ChatSession, ChatMessage } from '@/types';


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
        const newSession: Omit<ChatSession, 'id'> = {
            establishmentId,
            customerId,
            lastMessage: 'Conversation démarrée',
            lastMessageAt: new Date(), // Using client-side date for creation
            isArchived: false,
        };
        await setDoc(newSessionRef, newSession);
        return { id: newSessionRef.id, ...newSession };
    }
}


export async function sendMessage(chatSessionId: string, text: string, isUser: boolean) {
    const messagesRef = collection(db, 'chats', chatSessionId, 'messages');
    
    const messageData = {
        text,
        isUser,
        timestamp: serverTimestamp(),
    };
    await addDoc(messagesRef, messageData);

    await firebaseUpdateDoc(doc(db, 'chats', chatSessionId), {
        lastMessage: text,
        lastMessageAt: serverTimestamp(),
        isArchived: false,
    });
}

export function onNewMessage(chatSessionId: string, callback: (messages: ChatMessage[]) => void) {
    const messagesRef = collection(db, 'chats', chatSessionId, 'messages');
    const q = query(messagesRef, orderBy('timestamp', 'asc'));

    return onSnapshot(q, (snapshot) => {
        const messages = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatMessage));
        callback(messages);
    });
}
