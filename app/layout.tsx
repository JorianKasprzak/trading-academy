import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  title: 'PROJECT ALPHA • Trading is the game',
  description:
    'Start with $10,000 in virtual capital. Trade a simulated market and complete your first mission.',
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body>{children}</body>
    </html>
  );
}
