import Link from "next/link";
import { Logo } from "@/components/icons/logo";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen py-2">
      <div className="mb-8">
        <Link href="/" aria-label="Retour à la page d'accueil">
          <Logo className="h-12 w-auto" />
        </Link>
      </div>
      {children}
    </div>
  );
}
