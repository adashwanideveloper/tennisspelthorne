import '@fontsource-variable/archivo/standard.css';
import type { Metadata } from 'next';
import './styles.css';

export const metadata: Metadata = { robots: { index: false }, icons: { icon: '/brand/favicon.png' } };

export default function Layout({ children }: LayoutProps<'/admin'>) {
  return (
    <html lang="en-GB">
      {/* Each page writes its own name here, see PageHead. */}
      <head><title>Admin Panel</title></head>
      <body>{children}</body>
    </html>
  );
}
