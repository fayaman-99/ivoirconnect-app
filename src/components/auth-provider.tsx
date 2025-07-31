"use client";

import { useState, useEffect, ReactNode } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { AuthContext } from '@/lib/auth';

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
      
      const isAuthPage = pathname === '/login';
      const isHomePage = pathname === '/';
      const isPublicMenuPage = pathname.startsWith('/menu/');

      if (user) {
        // If user is logged in, redirect from login page to dashboard
        if (isAuthPage) {
          router.push('/dashboard');
        }
      } else {
        // If user is not logged in, redirect from protected pages to login
        // Allow access to public pages (home, login, public menus)
        if (!isAuthPage && !isHomePage && !isPublicMenuPage) {
          router.push('/login');
        }
      }
    });

    return () => unsubscribe();
  }, [router, pathname]);

  // Prevent rendering of protected pages while loading auth state
  if (loading) {
    return <div>Chargement...</div>;
  }
  
  const isAuthPage = pathname === '/login';
  const isHomePage = pathname === '/';
  const isPublicMenuPage = pathname.startsWith('/menu/');

  // If no user and not on a public page, don't render children to avoid flashes of content
  if (!user && !isAuthPage && !isHomePage && !isPublicMenuPage) {
      return <div>Redirection...</div>;
  }

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
}
