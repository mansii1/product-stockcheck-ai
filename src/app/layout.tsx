import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Product Image & Inventory Check",
  description:
    "Upload a product photo, get an AI analysis report, and check whether the required materials are in stock.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div>
              <p className="text-base font-semibold text-slate-900">
                Product Image &amp; Inventory Check
              </p>
              <p className="text-sm text-slate-500">
                Customer support tool
              </p>
            </div>
            <nav className="flex gap-1 text-sm font-medium">
              <Link
                href="/"
                className="rounded-md px-3 py-1.5 text-slate-700 transition hover:bg-slate-100"
              >
                Product check
              </Link>
              <Link
                href="/inventory"
                className="rounded-md px-3 py-1.5 text-slate-700 transition hover:bg-slate-100"
              >
                Inventory
              </Link>
            </nav>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8">
          {children}
        </main>

        <footer className="border-t border-slate-200 px-5 py-4 text-center text-xs text-slate-400">
          AI identifies the product and its materials; stock levels and the final
          verdict are calculated from the inventory.
        </footer>
      </body>
    </html>
  );
}
