import { notFound } from "next/navigation";
import { MenuClientContent } from '@/components/MenuClientContent';
import { getSerializableMenuDataBySlug } from "@/lib/server-database";

type MenuPageProps = {
  params: {
    slug: string
  }
}

// Composant serveur principal
export default async function MenuPage({ params }: MenuPageProps) {
    const { settings, categories, userId } = await getSerializableMenuDataBySlug(params.slug);

    if (!settings || !userId) {
        notFound();
    }
    
    // Délègue tout le rendu interactif au composant client,
    // en lui passant les données déjà sérialisées.
    return <MenuClientContent settings={settings} initialCategories={categories} establishmentId={userId} />;
}

    