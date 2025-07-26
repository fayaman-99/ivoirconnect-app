
"use server";

import { initializeApp, getApps, getApp, cert } from "firebase-admin/app";
import { getStorage } from "firebase-admin/storage";
import { auth } from "firebase-admin";

// Helper to safely initialize Firebase Admin SDK
function initializeFirebaseAdmin() {
    if (getApps().length > 0) {
        return getApp();
    }
    
    // In a managed environment like Firebase App Hosting,
    // initializeApp() can often be called without arguments 
    // to use Application Default Credentials.
    try {
       return initializeApp();
    } catch(e) {
        console.error("Standard initialization failed, falling back to service account key", e);
        // Fallback for local development or environments where GOOGLE_APPLICATION_CREDENTIALS is not set
         if (!process.env.SERVICE_ACCOUNT_KEY) {
            throw new Error("SERVICE_ACCOUNT_KEY environment variable is not set.");
        }
        const serviceAccount = JSON.parse(process.env.SERVICE_ACCOUNT_KEY);
        return initializeApp({
            credential: cert(serviceAccount)
        });
    }
}


export async function uploadFile(formData: FormData): Promise<{ url?: string, error?: string }> {
    try {
        const app = initializeFirebaseAdmin();
        const file = formData.get('file') as File | null;
        const userId = formData.get('userId') as string | null;

        if (!file) {
            return { error: 'Aucun fichier fourni.' };
        }
        if (!userId) {
            return { error: 'Utilisateur non identifié.'};
        }

        const bucketName = `${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}.appspot.com`;
        const bucket = getStorage(app).bucket(bucketName);
        
        const fileName = `${userId}/${Date.now()}-${file.name}`;
        const fileRef = bucket.file(fileName);

        const fileBuffer = Buffer.from(await file.arrayBuffer());

        await fileRef.save(fileBuffer, {
            metadata: {
                contentType: file.type,
            },
        });
        
        // Make the file public and get its URL
        await fileRef.makePublic();
        const publicUrl = fileRef.publicUrl();

        return { url: publicUrl };

    } catch (e: any) {
        console.error('Upload failed:', e);
        // Provide a more specific error message if possible
        let errorMessage = "Le téléversement a échoué. Veuillez réessayer.";
        if (e.code === 'storage/unauthorized') {
            errorMessage = "Vous n'êtes pas autorisé à téléverser des fichiers.";
        } else if (e.message) {
            errorMessage = e.message;
        }
        return { error: errorMessage };
    }
}
