import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/sonner';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#c96442',
};

export const metadata: Metadata = {
  title: 'Open CoDesign - أداة تصميم بالذكاء الاصطناعي',
  description:
    'حوّل أفكارك لتصاميم احترافية باستخدام الذكاء الاصطناعي. صمّم صفحات هبوط، لوحات تحكم، واجهات تطبيقات والمزيد.',
  keywords: [
    'AI Design',
    'تصميم',
    'ذكاء اصطناعي',
    'CoDesign',
    'UI/UX',
    'تصميم مواقع',
  ],
  authors: [{ name: 'Open CoDesign' }],
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'CoDesign',
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/icon-192.png' }],
  },
  openGraph: {
    title: 'Open CoDesign',
    description: 'أداة تصميم بالذكاء الاصطناعي',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground dark`}
      >
        {children}
        <Toaster richColors />
      </body>
    </html>
  );
}