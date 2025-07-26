
"use server";

import { initializeApp, getApps, App } from "firebase-admin/app";
import { getStorage } from "firebase-admin/storage";
import { storageBucket } from "@/lib/firebase";

// Helper function to initialize Firebase Admin SDK.
// This ensures we don't try to initialize the app more than once.
function initializeAdminApp(): App {
    const apps = getApps();
    if (apps.length > 0) {
        return apps[0] as App;
    }
    return initializeApp();
}

/**
 * Uploads a file to Firebase Storage and returns the public URL.
 * This is a server action and should only be called from server-side components or other server actions.
 * @param {FormData} formData - The form data containing the file to upload.
 * @returns {Promise<{ url: string; error: null } | { url: null; error: string }>} - The public URL of the uploaded file or an error message.
 */
export async function uploadFile(formData: FormData): Promise<{ url: string; error: null } | { url: null; error: string }> {
    try {
        initializeAdminApp();

        const file = formData.get("file") as File;
        if (!file) {
            return { url: null, error: "No file provided." };
        }

        const bucket = getStorage().bucket(storageBucket);
        const fileName = `${Date.now()}_${file.name}`;
        const blob = bucket.file(fileName);

        const blobStream = blob.createWriteStream({
            metadata: {
                contentType: file.type,
            },
        });

        const fileBuffer = Buffer.from(await file.arrayBuffer());

        await new Promise((resolve, reject) => {
            blobStream.on("error", (err) => {
                console.error("Blob stream error:", err);
                reject(err);
            });
            blobStream.on("finish", resolve);
            blobStream.end(fileBuffer);
        });

        const publicUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(fileName)}?alt=media`;

        return { url: publicUrl, error: null };
    } catch (error: any) {
        console.error("Error in uploadFile action:", error);
        return { url: null, error: error.message || "An unknown error occurred during upload." };
    }
}
