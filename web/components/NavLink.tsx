"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Props = {
    href: string;
    children: React.ReactNode;
    exact?: boolean;
};

export function NavLink({ href, children, exact = false }: Props) {
    const pathname = usePathname();
    const isActive = exact
        ? pathname === href
        : pathname === href || pathname.startsWith(`${href}/`);

    return (
        <Link
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={
                isActive
                    ? "text-sm font-medium text-neutral-900 underline underline-offset-8 decoration-2"
                    : "text-sm text-neutral-600 hover:text-neutral-900"
            }
        >
            {children}
        </Link>
    );
}
