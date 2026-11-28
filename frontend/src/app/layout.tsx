import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ChurnGuard - Customer Churn Prediction System',
  description: 'Intelligent customer churn prediction using ensemble learning',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-navy-950">{children}</body>
    </html>
  );
}
