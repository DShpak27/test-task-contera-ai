import { NextResponse } from "next/server";

export async function POST() {
    const url = process.env.N8N_WEBHOOK_URL;
    if (!url) {
        return NextResponse.json({ error: "N8N_WEBHOOK_URL is not set" }, { status: 500 });
    }

    try {
        const res = await fetch(url, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ source: "ui" }),
        });
        const text = await res.text();
        if (!res.ok) {
            return NextResponse.json(
                { error: `n8n returned ${res.status}`, body: text },
                { status: 502 }
            );
        }
        return NextResponse.json({ ok: true, response: text });
    } catch (err) {
        return NextResponse.json(
            { error: err instanceof Error ? err.message : "Failed to call n8n" },
            { status: 500 }
        );
    }
}
