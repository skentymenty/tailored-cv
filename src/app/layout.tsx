import type { Metadata } from "next";
import { IBM_Plex_Sans, Literata } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

const body = IBM_Plex_Sans({ variable: "--font-body", subsets: ["latin", "latin-ext", "greek"], weight: ["400", "500", "600"] });
const display = Literata({ variable: "--font-display", subsets: ["latin", "latin-ext", "greek"] });

export const metadata: Metadata = {
  title: "Tailored CV: an honest, tailored CV for every job, free",
  description: "Enter your career once and get a tailored CV for every job listing, with why-picked notes, a fit score, an ATS check and a free PDF.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  // Pages are prerendered; the visitor's language is applied in the browser (cookie or browser setting).
  return (
    <html lang="en" className={`${body.variable} ${display.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <AppProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </AppProvider>
      </body>
    </html>
  );
}
