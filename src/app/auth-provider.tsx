"use client";

import { useState, useEffect, ReactNode } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { AuthContext } from '@/lib/auth';
import { getEstablishmentSettings } from '@/lib/client-database';

// Ce composant est maintenant un pur composant client.
// Il ne fait que gérer l'état d'authentification et la redirection.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
          // Cette fonction vient de client-database.ts, elle est donc sûre.
          try {
              await getEstablishmentSettings(user.uid);
          } catch (error) {
              console.error("Erreur lors de la vérification/création des données utilisateur:", error);
          }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (loading) return; 

    const isAuthPage = pathname === '/login' || pathname === '/signup';
    const isPublicPage = pathname === '/' || pathname.startsWith('/menu/');

    if (user && isAuthPage) {
        router.push('/dashboard');
    } else if (!user && !isPublicPage && !isAuthPage) {
        router.push('/login');
    }

  }, [user, loading, pathname, router]);


  // Affiche un écran de chargement global pour éviter les flashs de contenu.
  if (loading) {
    return <div className="flex h-screen w-full items-center justify-center">Chargement...</div>;
  }

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
}
