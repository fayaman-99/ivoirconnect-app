
import { db } from "@/lib/firebase";
import { collection, getDocs, query, where, getDoc, doc } from "firebase/firestore";
import MenuClientPage from "./client-page";
import type { Establishment, Product, Category } from "./types";

async function getEstablishmentData(slug: string) {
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

    // Extract categories from establishment data or derive from products
    const categories = (establishmentData.categories || [...new Set(products.map(p => p.category))]).sort();

    const establishment: Establishment = {
        id: establishmentDoc.id,
        name: establishmentData.name,
        description: establishmentData.description,
        slug: establishmentData.slug,
        openingHours: establishmentData.openingHours,
    };

    return { establishment, products, categories };
}


export default async function MenuPage({ params }: { params: { id: string } }) {
    const data = await getEstablishmentData(params.id);

    if (!data) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <p>Oups! Cet établissement n'a pas été trouvé.</p>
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
