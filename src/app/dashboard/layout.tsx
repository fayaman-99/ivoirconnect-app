
"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  LogOut,
  Package,
  Settings,
  ShoppingCart,
  Menu,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { signOut } from "firebase/auth"
import { auth } from "@/lib/firebase"

import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet"


export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()

  const navLinks = [
    { href: "/dashboard", label: "Commandes", icon: ShoppingCart },
    { href: "/dashboard/products", label: "Produits", icon: Package },
    { href: "/dashboard/settings", label: "Paramètres", icon: Settings },
  ]

  const handleLogout = async () => {
    try {
      await signOut(auth)
      // La redirection sera gérée par AuthProvider
      router.push('/login')
    } catch (error) {
      console.error("Erreur lors de la déconnexion:", error)
      alert("Une erreur est survenue lors de la déconnexion.")
    }
  }

  const NavContent = () => (
     <nav className="grid items-start px-2 text-sm font-medium lg:px-4">
        {navLinks.map((link) => {
          const isActive = pathname === link.href
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 transition-all hover:text-primary",
                isActive
                  ? "bg-muted text-primary"
                  : "text-muted-foreground"
              )}
            >
              <link.icon className="h-4 w-4" />
              {link.label}
            </Link>
          )
        })}
      </nav>
  )


  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <div className="hidden border-r bg-muted/40 md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
            <Link href="/" className="flex items-center gap-2 font-semibold">
               <h1 className="text-xl font-bold">
                    <span className="text-primary">Ivoir</span><span className="text-accent">ConnecT</span>
                </h1>
            </Link>
          </div>
          <div className="flex-1">
            <NavContent />
          </div>
        </div>
      </div>
      <div className="flex flex-col">
        <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-4 lg:h-[60px] lg:px-6">
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="shrink-0 md:hidden"
              >
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col">
               <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
                  <Link href="/" className="flex items-center gap-2 font-semibold">
                    <h1 className="text-xl font-bold">
                        <span className="text-primary">Ivoir</span><span className="text-accent">ConnecT</span>
                    </h1>
                  </Link>
                </div>
              <NavContent />
            </SheetContent>
          </Sheet>

          <div className="w-full flex-1">
              {/* Potentiellement pour un champ de recherche plus tard */}
          </div>
           <Button onClick={handleLogout} variant="ghost" size="icon">
            <LogOut className="h-5 w-5" />
            <span className="sr-only">Déconnexion</span>
          </Button>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
