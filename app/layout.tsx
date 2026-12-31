import type { Metadata } from "next";
import { Gabarito, Instrument_Sans } from "next/font/google";
import "./globals.css";

import { SCRIPT } from "@/lib/preferences";

// Polices de la charte, auto-hébergées par next/font (aucun appel externe côté visiteur).
const gabarito = Gabarito({ variable: "--font-gabarito", subsets: ["latin"] });
const instrument = Instrument_Sans({ variable: "--font-instrument", subsets: ["latin"] });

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
    <html lang="fr" suppressHydrationWarning className={`${gabarito.variable} ${instrument.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
        {children}
      </body>
    </html>
  );
}
