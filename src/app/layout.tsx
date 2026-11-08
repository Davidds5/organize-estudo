import type { Metadata, Viewport } from 'next';
import { Bebas_Neue, Newsreader } from 'next/font/google';
import './globals.css';

const bebasNeue = Bebas_Neue({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-bebas-neue',
  display: 'swap',
});

const newsreader = Newsreader({
  subsets: ['latin'],
  variable: '--font-newsreader',
  display: 'swap',
  style: ['normal', 'italic'],
});

export const metadata: Metadata = {
  title: 'OrganizeEstudo | Jornada 180 Dias Clovin',
  description: 'Painel de Estudos Clovin Tátil para a jornada de 180 dias rumo ao Fullstack Pro.',
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'OrganizeEstudo',
  },
};

export const viewport: Viewport = {
  themeColor: '#A25E35',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <head>
        <meta name="theme-color" content="#A25E35" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="OrganizeEstudo" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
      </head>
      <body className={`${bebasNeue.variable} ${newsreader.variable} bg-canvas text-coffee min-h-screen min-h-[100dvh] selection:bg-terracotta/20 selection:text-terracotta pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)]`}>
        {children}
      </body>
    </html>
  );
}
