import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "next-themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import { I18nProvider } from "@/lib/i18n/context";
import { getSiteUrl } from "@/lib/seo/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = getSiteUrl();

const defaultDescription =
  "Mapa interativo de renda no Brasil: média salarial, limiar do Top 5% (P95), Índice de Gini e municípios por estado. Dados oficiais do IBGE — Censo 2022 e PNAD Contínua.";

export const metadata: Metadata = {
  metadataBase: siteUrl,
  applicationName: "Quanto Ganha",
  title: {
    default: "Quanto Ganha — Mapa de renda do Brasil (IBGE)",
    template: "%s · Quanto Ganha",
  },
  description: defaultDescription,
  keywords: [
    "IBGE",
    "renda",
    "mapa do Brasil",
    "municípios",
    "estados",
    "Gini",
    "desigualdade",
    "Censo 2022",
    "PNAD Contínua",
    "renda média",
    "percentil 95",
  ],
  authors: [{ name: "Quanto Ganha", url: siteUrl.href }],
  creator: "Quanto Ganha",
  publisher: "Quanto Ganha",
  category: "demographics",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    alternateLocale: ["en_US", "es"],
    url: siteUrl.href,
    siteName: "Quanto Ganha",
    title: "Quanto Ganha — Mapa de renda do Brasil (IBGE)",
    description: defaultDescription,
  },
  twitter: {
    card: "summary",
    title: "Quanto Ganha — Mapa de renda do Brasil (IBGE)",
    description: defaultDescription,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <TooltipProvider>
            <I18nProvider>{children}</I18nProvider>
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
