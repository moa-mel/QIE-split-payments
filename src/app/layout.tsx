import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'Split Payment', description: 'Programmable split payments on QIE' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
