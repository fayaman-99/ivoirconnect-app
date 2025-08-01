import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "./auth-provider"; // Mise à jour de l'import

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "IvoirConnecT",
  description: "La plateforme pour les commerces de Côte d'Ivoire",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className={inter.className}>
        <AuthProvider>
            {children}
        </AuthProvider>
        </body>
    </html>
  );
}
