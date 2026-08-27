import type { Metadata, Viewport } from 'next';
import { Inter, Playfair_Display } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-display',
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
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon-16x16.png',
    apple: '/apple-touch-icon.png',
  },
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#166534' },
    { media: '(prefers-color-scheme: dark)', color: '#166534' },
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
      <body className={`${inter.variable} ${playfair.variable} font-sans antialiased`}>
        {children}
      </body>
    </html>
  );
}
