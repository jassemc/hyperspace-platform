import type { Metadata } from "next";
import { Hanken_Grotesk } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { NavigationNudge } from "@/components/navigation-nudge";

const hanken = Hanken_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-hanken" });

export const metadata: Metadata = {
  // #74 (S-10): the tab title is what appears in browser history and in
  // every screenshot sent to the owner; it read "Create Next App".
  title: {
    default: "Hyperspace Staff",
    template: "%s · Hyperspace",
  },
  description: "Hyperspace coworking back office",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={hanken.variable}>
      <body className="font-sans antialiased">
        {children}
        <Toaster richColors closeButton />
        <NavigationNudge />
      </body>
    </html>
  );
}
