
'use server';

import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase-admin/storage";
import { getApps, initializeApp, cert } from "firebase-admin/app";

// Initialize Firebase Admin SDK if not already initialized
if (!getApps().length) {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY!);
    initializeApp({
        credential: cert(serviceAccount),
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

    const storage = getStorage();
    const bucket = storage.bucket();
    const buffer = Buffer.from(await file.arrayBuffer());
    const fileRef = bucket.file(path);

    await fileRef.save(buffer, {
      metadata: {
        contentType: file.type,
      },
    });

    const url = await getDownloadURL(fileRef);

    return { success: true, url };
  } catch (error: any) {
    console.error('Upload failed:', error);
    return { success: false, error: error.message };
  }
}
