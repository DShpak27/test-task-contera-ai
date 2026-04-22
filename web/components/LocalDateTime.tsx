"use client";

import { useEffect, useState } from "react";

type Props = {
    date: Date | string | null;
    fallback?: string;
};

function format(d: Date): string {
    return new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(d);
}

export function LocalDateTime({ date, fallback = "—" }: Props) {
    const iso = date == null ? null : date instanceof Date ? date.toISOString() : date;
    const [text, setText] = useState<string>(() => (iso ? format(new Date(iso)) : fallback));

    useEffect(() => {
        if (iso) setText(format(new Date(iso)));
    }, [iso]);

    if (!iso) return <>{fallback}</>;
    return (
        <time dateTime={iso} suppressHydrationWarning>
            {text}
        </time>
    );
}
