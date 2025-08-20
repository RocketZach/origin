// farmers-web/app/layout.tsx
import './globals.css';
import { Inter, Merriweather } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });
const merri = Merriweather({ subsets: ['latin'], weight: ['400','700'], variable: '--font-serif' });

export const metadata = { title: 'Local Farm Exchange' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${merri.variable} theme-barnyard`}>
        <div className="container">
          <header className="site-header barn-header">
            <a className="brand" href="/">
              <span className="barn-icon" aria-hidden>
                {/* lil' barn svg */}
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <path d="M3 10.5 12 5l9 5.5v8a1 1 0 0 1-1 1h-6v-5H10v5H4a1 1 0 0 1-1-1v-8Z" stroke="currentColor" strokeWidth="1.5"/>
                  <path d="M8 10h8M9.5 14h5" stroke="currentColor" strokeWidth="1.5"/>
                </svg>
              </span>
              <span className="brand-text">Local Farm Exchange</span>
            </a>
            <nav className="nav">
              <a href="/items" className="btn btn-ghost">Browse</a>
              <a href="/new" className="btn btn-primary btn-sm">+ New</a>
            </nav>
          </header>
          {children}
          <footer className="site-footer">
            <div className="fence" />
            <div className="footnote">Grown with ❤️ on the homestead</div>
          </footer>
        </div>
      </body>
    </html>
  );
}
