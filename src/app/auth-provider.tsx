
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
      try {
        setUser(user);
        
        const isAuthPage = pathname === '/login' || pathname === '/signup';
        const isHomePage = pathname === '/';
        const isPublicMenuPage = pathname.startsWith('/menu/');

        if (user) {
          // Tente de récupérer/créer le document pour l'utilisateur
          try {
              await getEstablishmentSettings(user.uid);
          } catch (error) {
              console.error("Erreur lors de la vérification/création des données utilisateur:", error);
              // Optionnel : déconnecter l'utilisateur ou afficher un message d'erreur persistant
          }

          // Si l'utilisateur est connecté et sur une page d'authentification, le rediriger
          if (isAuthPage) {
            router.push('/dashboard');
          }
        } else {
          // Si l'utilisateur n'est pas connecté et essaie d'accéder à une page protégée
          if (!isAuthPage && !isHomePage && !isPublicMenuPage) {
            router.push('/login');
          }
        }
      } catch (error) {
          console.error("Erreur inattendue dans AuthProvider:", error);
      } finally {
          // Cette ligne est cruciale : elle garantit que le chargement se termine
          // que l'utilisateur soit connecté ou non.
          setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router, pathname]);

  if (loading) {
    return <div>Chargement...</div>;
  }
  
  // Pour éviter un flash de contenu protégé, on peut ne rien afficher pendant la redirection
  const isProtectedPage = !['/login', '/signup', '/', '/menu/'].some(p => pathname.startsWith(p) || p === pathname);
  // On ne retourne rien si on charge, ou si l'utilisateur n'est pas connecté et sur une page protégée
  if (loading || (!user && isProtectedPage)) {
      return null;
  }

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
}
