import type { Metadata } from "next"
import localFont from "next/font/local"

import { Snow } from "@/components/Snow"
import { Terminal } from "@/components/Terminal"
import { VercelToolbar } from "@vercel/toolbar/next"

const Delko = localFont({
  src: [
    {
      path: "../public/fonts/Delko-Regular.woff",
      weight: "400",
      style: "normal"
    }
  ],
  variable: "--font-delko"
})

const ProtoMono = localFont({
  src: [
    {
      path: "../public/fonts/ProtoMono-Light.woff",
      weight: "300",
      style: "normal"
    },
    {
      path: "../public/fonts/ProtoMono-Regular.woff",
      weight: "400",
      style: "normal"
    },
    {
      path: "../public/fonts/ProtoMono-Medium.woff",
      weight: "500",
      style: "normal"
    },
    {
      path: "../public/fonts/ProtoMono-SemiBold.woff",
      weight: "600",
      style: "normal"
    }
  ],
  variable: "--font-proto-mono"
})

const TXA = localFont({
  src: [
    {
      path: "../public/fonts/TXA-Regular.woff",
      weight: "400",
      style: "normal"
    },
    {
      path: "../public/fonts/TXA-Bold.woff",
      weight: "700",
      style: "normal"
    }
  ],
  variable: "--font-txa"
})

const TronicaMono = localFont({
  src: [
    {
      path: "../public/fonts/TronicaMono.woff",
      weight: "400",
      style: "normal"
    }
  ],
  variable: "--font-tronica-mono"
})

const iAWriterQuattro = localFont({
  src: [
    {
      path: "../public/fonts/iAWriterQuattroS-Regular.woff2",
      weight: "400",
      style: "normal"
    },
    {
      path: "../public/fonts/iAWriterQuattroS-Italic.woff2",
      weight: "400",
      style: "italic"
    },
    {
      path: "../public/fonts/iAWriterQuattroS-Bold.woff2",
      weight: "600",
      style: "normal"
    },
    {
      path: "../public/fonts/iAWriterQuattroS-BoldItalic.woff2",
      weight: "600",
      style: "italic"
    }
  ],
  variable: "--font-ia-writer-quattro"
})

const iAWriterMono = localFont({
  src: [
    {
      path: "../public/fonts/iAWriterMonoS-Regular.woff2",
      weight: "400",
      style: "normal"
    },
    {
      path: "../public/fonts/iAWriterMonoS-Italic.woff2",
      weight: "400",
      style: "italic"
    },
    {
      path: "../public/fonts/iAWriterMonoS-Bold.woff2",
      weight: "600",
      style: "normal"
    },
    {
      path: "../public/fonts/iAWriterMonoS-BoldItalic.woff2",
      weight: "600",
      style: "italic"
    }
  ],
  variable: "--font-ia-writer-mono"
})

import "./globals.css"

let metadataBase: URL
if (process.env.VERCEL_URL) metadataBase = new URL("https://compsigh.club")
else metadataBase = new URL(`http://localhost:${process.env.PORT || 3000}`)

export const metadata: Metadata = {
  metadataBase,
  title: "compsigh",
  description:
    "The social computer science club at the University of San Francisco for meeting cool people and building cool things",
  openGraph: {
    images: "/og/root.png"
  }
}

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode
}>) {
  const shouldInjectToolbar = process.env.NODE_ENV === "development"
  return (
    <html
      lang="en"
      className={`${Delko.variable} ${ProtoMono.variable} ${TXA.variable} ${TronicaMono.variable} ${iAWriterMono.variable} ${iAWriterQuattro.variable}`}
    >
      <body>
        <main>
          {children}
          {shouldInjectToolbar && <VercelToolbar />}
        </main>
        <Snow />
        <Terminal />
      </body>
    </html>
  )
}
