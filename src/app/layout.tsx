import type { Metadata, Viewport } from "next";
import { Playfair_Display, Hanken_Grotesk, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";

const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
  display: "swap",
});

/* ── LocalBusiness structured data (schema.org) ──────────────────────
   Rich-result data for search engines: store type, phone, address,
   opening hours (Mon–Sat 8:30–20:00 per store info) and the four
   official social profiles. All facts come from the brand dossier. */
const LOCAL_BUSINESS_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "MobilePhoneStore",
  name: "ONE Mobile",
  slogan: "100% Trusted",
  url: "https://onemobileth.com",
  telephone: "+251919733358",
  email: "info@onemobileth.com",
  logo: "https://onemobileth.com/one-logo.png",
  image: "https://onemobileth.com/og-image.png",
  priceRange: "ETB",
  currenciesAccepted: "ETB",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Alemnesh Plaza, Bole Medhanialem (in front of Bole High School, near Edna Mall)",
    addressLocality: "Bole, Addis Ababa",
    addressCountry: "ET",
  },
  areaServed: "Addis Ababa",
  sameAs: [
    "https://tiktok.com/@onemobile77",
    "https://instagram.com/onemobileth",
    "https://facebook.com/onemobilethio",
    "https://youtube.com/@onemobileth",
  ],
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      opens: "08:30",
      closes: "20:00",
    },
  ],
};

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  // Resolves og:image / twitter:image to absolute production URLs
  metadataBase: new URL("https://onemobileth.com"),
  title: "ONE Mobile — 100% Trusted Mobile Store in Addis Ababa",
  description:
    "ONE Mobile — Addis Ababa's trusted destination for iPhones, Samsung devices, and premium mobile technology. Phone-exchange services, weekly published prices, and a four-platform digital presence. Alemnesh Plaza, Bole Medhanialem.",
  keywords: [
    "ONE Mobile",
    "ONE Mobile Ethiopia",
    "onemobileth",
    "iPhone Addis Ababa",
    "Samsung Ethiopia",
    "phone exchange Addis Ababa",
    "mobile store Bole",
    "Alemnesh Plaza phones",
    "100% Trusted",
  ],
  authors: [{ name: "ONE Mobile" }],
  icons: {
    icon: "/one-logo.png",
    apple: "/icon-192.png",
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "ONE Mobile — 100% Trusted Mobile Store in Addis Ababa",
    description:
      "iPhones, Samsung devices, PS5 consoles, cameras, and Ethiopia's favorite phone-exchange program. Alemnesh Plaza, Bole Medhanialem.",
    siteName: "ONE Mobile",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1344,
        height: 704,
        alt: "ONE Mobile — 100% Trusted. Addis Ababa's premium mobile store.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ONE Mobile",
    description: "100% Trusted — Addis Ababa's mobile destination.",
    images: ["/og-image.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0c10",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Preload the hero logo — it's above the fold on every page load
            and currently sits behind a <img src={BRAND.logo}>. Preloading
            shaves a round-trip off first paint. */}
        <link rel="preload" as="image" href="/one-logo.png" fetchPriority="high" />
        {/* LocalBusiness structured data — rich search results with
            phone, address, hours and socials. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(LOCAL_BUSINESS_JSON_LD) }}
        />
        {/* Apple touch icon — needed so iOS Safari's "Add to Home Screen"
            picks up the high-res icon. */}
        <link rel="apple-touch-icon" href="/icon-192.png" />
        {/* Always default to dark mode on every page load.
            The theme toggle is per-session only — refreshing always
            returns to dark mode. No localStorage persistence. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{localStorage.removeItem('hey-theme');document.documentElement.classList.remove('light')}catch(e){}})()`,
          }}
        />
        {/* Capture the PWA `beforeinstallprompt` event as early as possible.
            The "Install App" section is dynamically imported (it sits below
            the fold), so by the time it mounts the event may have already
            fired and been discarded. We grab it here at document load and
            stash it on window so the install button can use it on mount.
            Android/Chrome only fires this event when the page meets PWA
            installability criteria (manifest with 192+512 icons + a
            service worker with a fetch handler). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){window.__heyBIPEvent=null;window.__heyBIPListeners=window.__heyBIPListeners||[];function stash(e){e.preventDefault();window.__heyBIPEvent=e;window.__heyBIPListeners.forEach(function(fn){try{fn(e)}catch(_){}})}window.addEventListener('beforeinstallprompt',stash);window.addEventListener('appinstalled',function(){window.__heyBIPEvent=null;window.dispatchEvent(new Event('hey:appinstalled'))})})();`,
          }}
        />
      </head>
      <body
        className={`${hanken.variable} ${playfair.variable} ${geistMono.variable} antialiased text-foreground`}
      >
        {children}
        <Toaster />
        <SonnerToaster position="top-center" richColors />
        {/* Register the service worker — required for PWA installability.
            Android/Chrome only fires `beforeinstallprompt` when a SW with
            a fetch handler is active. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(e){console.warn('SW registration failed:',e)})})}`,
          }}
        />
      </body>
    </html>
  );
}
