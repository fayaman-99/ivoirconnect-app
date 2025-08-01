"use client";

import { createContext, useContext } from 'react';
import type { User } from 'firebase/auth';

interface AuthContextType {
  user: User | null;
  loading: boolean;
}

// Contexte simple et neutre, sans dépendance
export const AuthContext = createContext<AuthContextType>({ user: null, loading: true });

// Hook pour utiliser le contexte
export function useAuth() {
  return useContext(AuthContext);
}
