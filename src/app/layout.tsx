import React from 'react'
import type { Metadata } from 'next'
import './styles.css'

export const metadata: Metadata = {
  title: 'DejaView',
  description:
    'A private daily journal for noticing how you feel, what you do, and how you change over time.',
  robots: {
    index: false,
    follow: false,
  },
  icons: {
    icon: '/calendar.svg',
    shortcut: '/calendar.svg',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-paper text-ink antialiased">{children}</body>
    </html>
  )
}
