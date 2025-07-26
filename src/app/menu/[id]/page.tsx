
import ClientMenuPage from './client-page';

export default function MenuPage({ params }: { params: { id: string } }) {
    // We pass the params to a dedicated client component.
    // This is the recommended pattern to avoid issues with params access in client components.
    return <ClientMenuPage params={params} />;
}
