
"use server";

import { initializeApp, getApps, App } from "firebase-admin/app";
import { getStorage } from "firebase-admin/storage";
import { storageBucket } from "@/lib/firebase";

// Initialize Firebase Admin SDK.
// In a managed environment like App Hosting, the SDK should automatically
// discover the necessary credentials.
let app: App;
if (!getApps().length) {
    app = initializeApp();
} else {
    app = getApps()[0];
}

export async function uploadFile(formData: FormData) {
  try {
    const file = formData.get("file") as File;
    if (!file) {
      return { error: "No file provided." };
    }

    if (!storageBucket) {
        return { error: "Firebase storage bucket name is not configured."}
    }

    // Explicitly provide the bucket name to the getBucket method.
    const bucket = getStorage(app).bucket(storageBucket);
    const fileName = `${Date.now()}-${file.name}`;
    const fileBuffer = Buffer.from(await file.arrayBuffer());

    const blob = bucket.file(fileName);
    const blobStream = blob.createWriteStream({
      metadata: {
        contentType: file.type,
      },
      public: true, // Make the file public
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

    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${fileName}`;
    
    return { url: publicUrl, hint: "custom image" };

  } catch (error: any) {
    console.error("Upload file action error:", error);
    return { error: error.message };
  }
}
