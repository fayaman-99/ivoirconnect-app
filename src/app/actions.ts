
"use server";

import { initializeApp, getApps, getApp } from "firebase-admin/app";
import { getStorage } from "firebase-admin/storage";

// Helper to safely initialize Firebase Admin SDK
function initializeFirebaseAdmin() {
    if (getApps().length > 0) {
        return getApp();
    }
    // In a managed environment like Firebase App Hosting,
    // initializeApp() can be called without arguments 
    // to use Application Default Credentials.
    return initializeApp();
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
