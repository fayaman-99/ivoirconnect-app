import { getMenuDataBySlug } from '@/lib/firebase-admin';
import { notFound } from "next/navigation";
import { MenuClientContent } from '@/components/MenuClientContent';

type MenuPageProps = {
  params: {
    slug: string
  }
}

// Composant serveur principal
export default async function MenuPage({ params }: MenuPageProps) {
    const { settings, categories, userId } = await getMenuDataBySlug(params.slug);

    if (!settings || !userId) {
        notFound();
    }
    
    // Délègue tout le rendu interactif au composant client,
    // en lui passant les données récupérées sur le serveur.
    return <MenuClientContent settings={settings} initialCategories={categories} establishmentId={userId} />;
}
