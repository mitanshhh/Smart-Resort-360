import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Libre_Caslon_Text, Hanken_Grotesk } from 'next/font/google';
import './globals.css';

const caslon = Libre_Caslon_Text({
  weight: ['400', '700'],
  subsets: ['latin'],
  variable: '--font-caslon',
  display: 'swap',
});

const hanken = Hanken_Grotesk({
  subsets: ['latin'],
  variable: '--font-hanken',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Smart Resort 360 - Digital Concierge',
  description: 'Resort digital concierge platform with QR check-in, AI chatbot, and service requests',
  keywords: ['resort', 'concierge', 'hotel', 'PWA', 'digital', 'check-in'],
  authors: [{ name: 'Smart Resort 360' }],
  creator: 'Smart Resort 360',
  publisher: 'Smart Resort 360',
  robots: 'index, follow',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://smartresort360.com',
    siteName: 'Smart Resort 360',
    title: 'Smart Resort 360 - Digital Concierge',
    description: 'Resort digital concierge platform with QR check-in, AI chatbot, and service requests',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Smart Resort 360',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Smart Resort 360 - Digital Concierge',
    description: 'Resort digital concierge platform with QR check-in, AI chatbot, and service requests',
    images: ['/og-image.png'],
  },

  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FAF8F5' },
    { media: '(prefers-color-scheme: dark)', color: '#FAF8F5' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className={`${hanken.variable} ${caslon.variable} font-sans antialiased bg-background text-foreground selection:bg-primary/20 selection:text-primary`}>
        {children}
        
        {/* Google Analytics Mock / Placeholder */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-XXXXXXXXXX');
          `}
        </Script>
      </body>
    </html>
  );
}
