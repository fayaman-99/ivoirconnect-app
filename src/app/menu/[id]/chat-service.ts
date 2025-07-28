
"use client";

import { 
    collection, 
    query, 
    where, 
    getDocs, 
    addDoc, 
    serverTimestamp,
    orderBy,
    onSnapshot,
    doc,
    updateDoc,
    limit,
    Timestamp
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { v4 as uuidv4 } from 'uuid';
import type { ChatSession, ChatMessage } from './types';


const CUSTOMER_ID_KEY = 'anonymous_customer_id';

/**
 * Gets or creates an anonymous customer ID and stores it in localStorage.
 */
export const getAnonymousCustomerId = (): string => {
    if (typeof window === 'undefined') {
        // Return a placeholder or handle server-side case appropriately
        return `server-id-${Math.random()}`; 
    }
    let customerId = localStorage.getItem(CUSTOMER_ID_KEY);
    if (!customerId) {
        customerId = uuidv4();
        localStorage.setItem(CUSTOMER_ID_KEY, customerId);
    }
    return customerId;
};

/**
 * Finds an existing chat session or creates a new one.
 * @param establishmentId The ID of the establishment.
 * @param customerId The anonymous ID of the customer.
 * @returns The chat session object.
 */
export const getChatSession = async (establishmentId: string, customerId: string): Promise<ChatSession> => {
    const chatCollection = collection(db, "chats");
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    // Simplified query to avoid complex indexes.
    const q = query(
        chatCollection, 
        where("establishmentId", "==", establishmentId), 
        where("customerId", "==", customerId)
    );

    const snapshot = await getDocs(q);

    // Client-side filtering
    const recentSessions = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() } as ChatSession))
        .filter(session => {
            const createdAt = session.createdAt?.toDate();
            return !session.isDeleted && createdAt && createdAt >= twentyFourHoursAgo;
        })
        .sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));


    if (recentSessions.length > 0) {
        return recentSessions[0];
    } else {
        const newSessionData = {
            establishmentId,
            customerId,
            createdAt: serverTimestamp(),
            lastMessage: "Nouvelle conversation",
            isReadByEstablishment: false,
            isDeleted: false, 
        };
        const docRef = await addDoc(chatCollection, newSessionData);
        return { id: docRef.id, ...newSessionData, createdAt: Timestamp.now() } as ChatSession;
    }
};

/**
 * Sends a new message in a chat session.
 * @param sessionId The ID of the chat session.
 * @param senderId The ID of the message sender.
 * @param text The content of the message.
 * @param establishmentId The ID of the establishment (required to check sender role).
 */
export const sendMessage = async (sessionId: string, senderId: string, text: string, establishmentId: string) => {
    const messagesCollection = collection(db, "chats", sessionId, "messages");
    await addDoc(messagesCollection, {
        senderId,
        text,
        timestamp: serverTimestamp()
    });
    
    const isCustomerMessage = senderId !== establishmentId;

    const sessionRef = doc(db, "chats", sessionId);
    await updateDoc(sessionRef, {
        lastMessage: text,
        createdAt: serverTimestamp(), // Update timestamp to bring conversation to top
        isReadByEstablishment: !isCustomerMessage, // Set to false if customer sends a message
    });
};

/**
 * Marks a chat session as read by the establishment.
 * @param sessionId The ID of the chat session.
 */
export const markSessionAsRead = async (sessionId: string) => {
    try {
        const sessionRef = doc(db, "chats", sessionId);
        await updateDoc(sessionRef, {
            isReadByEstablishment: true
        });
    } catch (error) {
        console.error("Error marking session as read:", error);
        // Optionally, handle this error in the UI
    }
};


/**
 * Listens for new messages in real-time.
 * @param sessionId The ID of the chat session.
 * @param callback The function to call with the new list of messages.
 * @returns An unsubscribe function.
 */
export const onNewMessage = (sessionId: string, callback: (messages: ChatMessage[]) => void) => {
    const messagesCollection = collection(db, "chats", sessionId, "messages");
    
    const q = query(
        messagesCollection, 
        orderBy("timestamp", "asc")
    );

    return onSnapshot(q, (snapshot) => {
        const messages = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatMessage));
        callback(messages);
    }, (error) => {
        console.error("Error listening to messages:", error);
    });
};

    
