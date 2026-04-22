import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { NavLink } from "@/components/NavLink";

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
                        <NavLink href="/" exact>
                            Dashboard
                        </NavLink>
                        <NavLink href="/issues">Issues</NavLink>
                        <NavLink href="/accounts">Accounts</NavLink>
                    </nav>
                </header>
                <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8">{children}</main>
            </body>
        </html>
    );
}
