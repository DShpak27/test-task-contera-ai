import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

export const metadata: Metadata = {
    title: "DailyCheck",
    description: "Google Ads daily monitoring dashboard",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html
            lang="en"
            className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
        >
            <body className="min-h-full flex flex-col bg-neutral-50 text-neutral-900">
                <header className="border-b border-neutral-200 bg-white">
                    <nav className="max-w-6xl mx-auto px-6 py-4 flex items-center gap-6">
                        <Link href="/" className="font-semibold text-lg">
                            DailyCheck
                        </Link>
                        <Link href="/" className="text-sm text-neutral-600 hover:text-neutral-900">
                            Dashboard
                        </Link>
                        <Link
                            href="/issues"
                            className="text-sm text-neutral-600 hover:text-neutral-900"
                        >
                            Issues
                        </Link>
                        <Link
                            href="/accounts"
                            className="text-sm text-neutral-600 hover:text-neutral-900"
                        >
                            Accounts
                        </Link>
                    </nav>
                </header>
                <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8">{children}</main>
            </body>
        </html>
    );
}
