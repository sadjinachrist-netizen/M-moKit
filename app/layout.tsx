import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// Police de la charte, auto-hébergée par next/font (aucun appel externe côté visiteur).
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "MémoKit · Le kit du mémoire",
    template: "%s · MémoKit",
  },
  description:
    "Thèmes de mémoire cadrés, plusieurs approches et documents modèles pour les étudiants de L3 informatique au Togo.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
