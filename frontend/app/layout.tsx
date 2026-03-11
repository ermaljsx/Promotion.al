import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Kape Oferten | Oferta.al',
  description: 'Agregator kosto-efektiv i ofertave dhe zbritjeve nga dyqanet shqiptare.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="sq">
      <body className={`${inter.className} bg-black text-white min-h-screen selection:bg-white selection:text-black`}>
        <header className="border-b-2 border-white/10 px-6 py-8">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <h1 className="text-3xl font-black uppercase tracking-tighter">
              Kape <span className="opacity-50">Oferten</span>
            </h1>
            <nav>
              {/* Optional top nav links */}
            </nav>
          </div>
        </header>
        <main className="max-w-7xl mx-auto p-6 md:p-8">
          {children}
        </main>
      </body>
    </html>
  );
}
