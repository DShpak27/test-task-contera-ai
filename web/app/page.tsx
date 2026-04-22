import Link from "next/link";
import { RunCheckButton } from "@/components/RunCheckButton";
import { getDashboardStats } from "@/lib/queries";

export const dynamic = "force-dynamic";

function formatDate(d: Date | null): string {
    if (!d) return "—";
    return new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(d);
}

function StatCard({
    label,
    value,
    tone,
}: {
    label: string;
    value: string | number;
    tone?: "default" | "good" | "bad";
}) {
    const toneCls =
        tone === "good" ? "text-emerald-700" : tone === "bad" ? "text-red-700" : "text-neutral-900";
    return (
        <div className="rounded-lg border border-neutral-200 bg-white p-5">
            <div className="text-xs uppercase tracking-wide text-neutral-500">{label}</div>
            <div className={`mt-2 text-3xl font-semibold ${toneCls}`}>{value}</div>
        </div>
    );
}

export default async function DashboardPage() {
    const stats = await getDashboardStats();
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">Dashboard</h1>
                <RunCheckButton />
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                <StatCard label="Accounts" value={stats.totalAccounts} />
                <StatCard label="Passed" value={stats.passed} tone="good" />
                <StatCard label="Failed" value={stats.failed} tone="bad" />
                <StatCard label="Issues" value={stats.issues} />
                <StatCard label="Last check" value={formatDate(stats.lastCheckedAt)} />
            </div>

            <div className="flex gap-4 text-sm">
                <Link href="/issues" className="text-neutral-600 underline hover:text-neutral-900">
                    View all issues →
                </Link>
                <Link
                    href="/accounts"
                    className="text-neutral-600 underline hover:text-neutral-900"
                >
                    View accounts →
                </Link>
            </div>
        </div>
    );
}
