
"use client";

import { useState, useEffect, ReactNode } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { AuthContext } from '@/lib/auth';
import { getEstablishmentSettings } from '@/lib/database';

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      
      const isAuthPage = pathname === '/login' || pathname === '/signup';
      const isHomePage = pathname === '/';
      const isPublicMenuPage = pathname.startsWith('/menu/');

      if (user) {
        // C'est ici que nous créons le document si c'est la première connexion
        try {
            await getEstablishmentSettings(user.uid);
        } catch (error) {
            console.error("Erreur lors de la vérification/création des données utilisateur:", error);
            // Gérer l'erreur, peut-être déconnecter l'utilisateur ou afficher un message
        }

        // Si l'utilisateur est connecté, le rediriger depuis les pages d'authentification vers le tableau de bord
        if (isAuthPage) {
          router.push('/dashboard');
        }
      } else {
        // Si l'utilisateur n'est pas connecté, le rediriger vers la page de connexion s'il est sur une page protégée
        if (!isAuthPage && !isHomePage && !isPublicMenuPage) {
          router.push('/login');
        }
      }
       setLoading(false);
    });

    return () => unsubscribe();
  }, [router, pathname]);

  if (loading) {
    return <div>Chargement...</div>;
  }
  
  const isAuthPage = pathname === '/login' || pathname === '/signup';
  const isHomePage = pathname === '/';
  const isPublicMenuPage = pathname.startsWith('/menu/');

  // Si aucun utilisateur et pas sur une page publique, ne pas rendre les enfants pour éviter les flashs de contenu
  if (!user && !isAuthPage && !isHomePage && !isPublicMenuPage) {
      return <div>Redirection...</div>;
  }

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
}
