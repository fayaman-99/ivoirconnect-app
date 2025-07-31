
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { storage } from "./firebase";

/**
 * Téléverse une image de produit sur Firebase Storage.
 * @param file Le fichier image à téléverser.
 * @param userId L'ID de l'utilisateur pour structurer le chemin.
 * @returns Une promesse qui résout avec l'URL de téléchargement et le chemin du fichier.
 */
export async function uploadProduitImage(file: File, userId: string): Promise<{ url: string, path: string }> {
  if (!file) {
    throw new Error("Aucun fichier fourni pour le téléversement.");
  }
  if (!userId) {
      throw new Error("L'ID utilisateur est requis pour le téléversement.")
  }

  // Créer un nom de fichier sûr et un chemin structuré
  const safeFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
  const path = `produits/${userId}/${Date.now()}_${safeFileName}`;
  
  const storageRef = ref(storage, path);

  try {
    const snapshot = await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(snapshot.ref);
    return { url: downloadURL, path: path };
  } catch (error: any) {
    console.error(`Erreur lors du téléversement du fichier vers: ${path}`, error);
    throw new Error(error.message || `Le téléversement du fichier a échoué. Erreur Firebase: ${error.code}`);
  }
}


/**
 * Supprime une image de Firebase Storage.
 * @param path Le chemin complet du fichier dans Firebase Storage.
 * @returns Une promesse qui se résout lorsque la suppression est terminée.
 */
export async function deleteImage(path: string): Promise<void> {
    if (!path) {
        console.warn("Aucun chemin fourni, la suppression de l'image est ignorée.");
        return;
    }
    const imageRef = ref(storage, path);
    try {
        await deleteObject(imageRef);
    } catch (error: any) {
        // Si l'erreur est 'storage/object-not-found', on ne la propage pas.
        // C'est normal si le fichier a déjà été supprimé ou n'a jamais existé.
        if (error.code === 'storage/object-not-found') {
            console.log(`L'image à supprimer n'a pas été trouvée à l'adresse : ${path}`);
        } else {
            // Pour les autres erreurs, on les affiche et on les propage.
            console.error(`Erreur lors de la suppression de l'image à l'adresse ${path}:`, error);
            throw error;
        }
    }
}
