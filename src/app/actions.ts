
'use server';

import { getStorage } from "firebase-admin/storage";
import { getApps, initializeApp } from "firebase-admin/app";

// Initialize Firebase Admin SDK if not already initialized
// In a managed environment, it should discover credentials automatically,
// but we need to specify the storage bucket.
if (!getApps().length) {
    initializeApp({
        storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    });
}

export async function uploadFile(formData: FormData) {
  try {
    const file = formData.get('file') as File;
    const path = formData.get('path') as string;

    if (!file) {
      return { success: false, error: 'No file provided.' };
    }
     if (!path) {
      return { success: false, error: 'No path provided.' };
    }

    // Get the default bucket from the initialized app
    const storage = getStorage();
    const bucket = storage.bucket(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET); 
    
    const buffer = Buffer.from(await file.arrayBuffer());
    const fileRef = bucket.file(path);

    await fileRef.save(buffer, {
      metadata: {
        contentType: file.type,
      },
    });
    
    // Make the file public to get a predictable URL
    await fileRef.makePublic();

    // The public URL is in a standard format
    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${path}`;

    return { success: true, url: publicUrl };
  } catch (error: any)
{
    console.error('Upload failed:', error);
    return { success: false, error: error.message };
  }
}
