
"use client";

import { useState, useEffect, ReactNode } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { AuthContext } from '@/lib/auth';
import { getEstablishmentSettings } from '@/lib/client-database';

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
          // L'utilisateur est connecté, s'assurer que ses données existent
          try {
              await getEstablishmentSettings(user.uid);
          } catch (error) {
              console.error("Erreur lors de la vérification/création des données utilisateur:", error);
              // Optionnel: déconnecter l'utilisateur ou afficher un message d'erreur
          }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Gestion des redirections
  useEffect(() => {
    if (loading) return; // Ne rien faire tant que l'état d'authentification n'est pas connu

    const isAuthPage = pathname === '/login' || pathname === '/signup';
    const isPublicPage = pathname === '/' || pathname.startsWith('/menu/');

    if (user && isAuthPage) {
        // Utilisateur connecté sur une page d'authentification -> redirection vers le dashboard
        router.push('/dashboard');
    } else if (!user && !isPublicPage && !isAuthPage) {
        // Utilisateur déconnecté sur une page protégée -> redirection vers le login
        router.push('/login');
    }

  }, [user, loading, pathname, router]);


  if (loading) {
    return <div>Chargement...</div>;
  }
  
  // Pour éviter un flash de contenu protégé, on peut ne rien afficher pendant la redirection
  const isProtectedPage = !['/login', '/signup', '/', '/menu/'].some(p => pathname.startsWith(p) || p === pathname);
  if (!user && isProtectedPage) {
      return null;
  }


  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
}
