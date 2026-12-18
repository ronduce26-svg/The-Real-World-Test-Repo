import { Geist } from 'next/font/google'
import type { Metadata, Viewport } from 'next'
import { Analytics } from '@vercel/analytics/next'
import { Toaster } from 'sonner'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })

export const metadata: Metadata = {
  title: 'Beaulieu Gestion Locative | Votre immeuble, notre engagement',
  description: 'Gestion locative humaine et rigoureuse pour propriétaires de multiplexes à Laval, Montréal-Nord et sur la Rive-Nord.',
  keywords: ['gestion locative', 'Laval', 'multiplexe', 'immobilier', 'gestion immobilière'],
  openGraph: { title: 'Beaulieu Gestion Locative', description: 'Une gestion locative qui vous redonne du temps.', locale: 'fr_CA', type: 'website' },
}
export const viewport: Viewport = { colorScheme: 'dark', themeColor: '#0b1220' }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr-CA" className="bg-background"><body className={geist.variable}>{children}<Toaster position="top-left" theme="dark" richColors closeButton duration={4000} visibleToasts={3} />{process.env.NODE_ENV === 'production' && <Analytics />}</body></html>
}
