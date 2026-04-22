"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function RunCheckButton() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<string | null>(null);

    async function handleClick() {
        setLoading(true);
        setMessage(null);
        try {
            const res = await fetch("/api/run-check", { method: "POST" });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setMessage(data.error ?? `Error: ${res.status}`);
            } else {
                setMessage("Check triggered. Refreshing…");
                // невелика затримка щоб n8n встиг записати
                setTimeout(() => {
                    router.refresh();
                    setMessage(null);
                }, 1500);
            }
        } catch (err) {
            setMessage(err instanceof Error ? err.message : "Unknown error");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="flex items-center gap-3">
            <button
                type="button"
                onClick={handleClick}
                disabled={loading}
                className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-50"
            >
                {loading ? "Running…" : "Run check"}
            </button>
            {message && <span className="text-xs text-neutral-600">{message}</span>}
        </div>
    );
}
