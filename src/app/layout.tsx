import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { CartProvider } from "@/components/providers/CartProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Kerico Grillhouse",
  description: "Pedidos en línea de Kerico Grillhouse",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-neutral-950 text-white">
        <CartProvider>
          <header className="border-b border-white/10">
            <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
              <Link href="/" className="text-lg font-bold tracking-tight">
                Kerico <span className="text-orange-500">Grillhouse</span>
              </Link>
              <div className="flex gap-6 text-sm text-white/70">
                <Link href="/menu" className="hover:text-white">Menú</Link>
                <Link href="/carrito" className="hover:text-white">Carrito</Link>
              </div>
            </nav>
          </header>
          <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 pb-28">{children}</main>
        </CartProvider>
      </body>
    </html>
  );
}
