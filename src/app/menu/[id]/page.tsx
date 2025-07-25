

import { db } from "@/lib/firebase";
import { collection, getDocs, query, where, getDoc, doc } from "firebase/firestore";
import MenuClientPage from "./client-page";
import type { Establishment, Product, Category } from "./types";

async function getEstablishmentData(slug: string) {
    try {
        // Query for the establishment by slug
        const establishmentsRef = collection(db, "establishments");
        const q = query(establishmentsRef, where("slug", "==", slug));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            return null;
        }

        const establishmentDoc = querySnapshot.docs[0];
        const establishmentData = establishmentDoc.data();

        // Fetch products
        const productsRef = collection(db, "establishments", establishmentDoc.id, "products");
        const productsSnapshot = await getDocs(productsRef);
        const products = productsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Product[];

        // Extract categories from products
        const categories = [...new Set(products.map(p => p.category))].sort();

        const establishment: Establishment = {
            id: establishmentDoc.id,
            name: establishmentData.name,
            description: establishmentData.description,
            slug: establishmentData.slug,
            openingHours: establishmentData.openingHours,
            logo: establishmentData.logo,
        };

        return { establishment, products, categories };
    } catch (error) {
        console.error("Error fetching establishment data:", error);
        // This might happen due to Firestore rules or network issues.
        // We return null to show a friendly error message to the user.
        return null;
    }
}


export default async function MenuPage({ params }: { params: { id: string } }) {
    const data = await getEstablishmentData(params.id);

    if (!data) {
        return (
            <div className="flex items-center justify-center min-h-screen text-center p-4">
                <div>
                    <h1 className="text-2xl font-bold mb-2">Oups! Établissement introuvable.</h1>
                    <p className="text-muted-foreground">Le lien est peut-être incorrect ou l'établissement n'existe plus. <br/>Veuillez vérifier auprès du commerçant.</p>
                </div>
            </div>
        );
    }
    
    const { establishment, products, categories } = data;

    return (
        <MenuClientPage 
            establishment={establishment}
            initialProducts={products}
            initialCategories={categories}
        />
    );
}

    
