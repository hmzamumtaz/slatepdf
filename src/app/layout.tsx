import './globals.css';

/**
 * Pass-through root layout. The <html> element is rendered by the English
 * and locale root layouts (src/app/(en)/layout.tsx and
 * src/app/[lang]/layout.tsx) so each locale page serves its own lang in the
 * server HTML. The top-level layout cannot see the locale param, so it
 * cannot set lang itself. This file only loads the global stylesheet.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
