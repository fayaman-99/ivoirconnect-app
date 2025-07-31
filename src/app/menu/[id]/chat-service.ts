
'use client';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc, serverTimestamp, doc, setDoc, onSnapshot, orderBy, updateDoc as firebaseUpdateDoc, Timestamp } from 'firebase/firestore';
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

export async function getOrCreateChatSession(establishmentId: string, customerId: string): Promise<ChatSession> {
    const chatsRef = collection(db, 'chats');
    const q = query(
        chatsRef, 
        where('establishmentId', '==', establishmentId), 
        where('customerId', '==', customerId)
    );

    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        return { id: doc.id, ...doc.data() } as ChatSession;
    } else {
        const newSessionRef = doc(chatsRef);
        const newSessionData = {
            id: newSessionRef.id,
            establishmentId,
            customerId,
            lastMessage: 'Conversation démarrée',
            lastMessageAt: Timestamp.now(),
            isArchived: false,
        };
        await setDoc(newSessionRef, newSessionData);
        return newSessionData as ChatSession;
    }
}


export async function sendMessage(chatSessionId: string, text: string, isUser: boolean) {
    if (!chatSessionId || !text.trim()) {
        throw new Error("Chat session ID and text are required.");
    }

    const messagesRef = collection(db, 'chats', chatSessionId, 'messages');
    
    // Add the new message
    await addDoc(messagesRef, {
        text,
        isUser,
        timestamp: serverTimestamp(),
    });

    // Update the parent chat document
    await firebaseUpdateDoc(doc(db, 'chats', chatSessionId), {
        lastMessage: text,
        lastMessageAt: serverTimestamp(),
        isArchived: false, // Un-archive on new message
    });
}

export function onNewMessage(chatSessionId: string, callback: (messages: ChatMessage[]) => void) {
    const messagesRef = collection(db, 'chats', chatSessionId, 'messages');
    const q = query(messagesRef, orderBy('timestamp', 'asc'));

    return onSnapshot(q, (snapshot) => {
        const messages = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatMessage));
        callback(messages);
    }, (error) => {
        console.error("Error listening to new messages: ", error);
        // Optionally, you can pass the error to the callback
    });
}
