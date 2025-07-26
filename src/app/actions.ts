"use server";

import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getStorage } from "firebase-admin/storage";
import { storageBucket } from "@/lib/firebase";

// Initialize Firebase Admin SDK if not already initialized
if (!getApps().length) {
    try {
        if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
            const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
            initializeApp({
                credential: cert(serviceAccount),
                storageBucket: storageBucket,
            });
        } else {
             // This will initialize the SDK with Application Default Credentials
             // which is the standard for environments like Cloud Run
            initializeApp({
                storageBucket: storageBucket,
            });
        }
    } catch (error: any) {
        console.error("Firebase Admin initialization error:", error.message);
    }
}


export async function uploadFile(formData: FormData) {
  try {
    const file = formData.get("file") as File;
    if (!file) {
      return { error: "No file provided." };
    }

    const bucket = getStorage().bucket();
    const fileName = `${Date.now()}-${file.name}`;
    const fileBuffer = Buffer.from(await file.arrayBuffer());

    const blob = bucket.file(fileName);
    const blobStream = blob.createWriteStream({
      metadata: {
        contentType: file.type,
      },
    });

    await new Promise((resolve, reject) => {
      blobStream.on("error", (err) => {
        console.error("Blob stream error:", err);
        reject(err);
      });
      blobStream.on("finish", () => {
        resolve(true);
      });
      blobStream.end(fileBuffer);
    });

    const publicUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(fileName)}?alt=media`;
    
    return { url: publicUrl, hint: "custom image" };

  } catch (error: any) {
    console.error("Upload file action error:", error);
    return { error: error.message };
  }
}
