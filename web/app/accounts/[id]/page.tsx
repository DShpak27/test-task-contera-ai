import Link from "next/link";
import { notFound } from "next/navigation";
import { getAccountDetails } from "@/lib/queries";

export const dynamic = "force-dynamic";

const TRIGGER_LABEL: Record<string, string> = {
    ctr_decreased: "CTR decreased",
    impressions_decreased: "Impressions decreased",
    avg_cpc_increased: "Avg CPC increased",
    conversions_decreased: "Conversions decreased",
    cost_per_conv_increased: "Cost per conversion increased",
};

function fmtDate(d: Date | null): string {
    if (!d) return "—";
    return new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(d);
}

function fmt(n: number): string {
    return Number.isInteger(n) ? String(n) : n.toFixed(4);
}

export default async function AccountPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    let accountId: bigint;
    try {
        accountId = BigInt(id);
    } catch {
        notFound();
    }
    const account = await getAccountDetails(accountId!);
    if (!account) notFound();

    const status = account.status;
    const statusCls = !status
        ? "bg-neutral-100 text-neutral-600"
        : status === "passed"
          ? "bg-emerald-100 text-emerald-800"
          : "bg-red-100 text-red-800";

    return (
        <div className="space-y-6">
            <div>
                <Link href="/accounts" className="text-sm text-neutral-500 hover:text-neutral-900">
                    ← Back to accounts
                </Link>
                <h1 className="mt-2 text-2xl font-semibold">{account.name}</h1>
                <div className="mt-1 font-mono text-xs text-neutral-500">{account.id}</div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-lg border border-neutral-200 bg-white p-5">
                    <div className="text-xs uppercase tracking-wide text-neutral-500">
                        Last status
                    </div>
                    <div className="mt-2">
                        <span className={`rounded px-2 py-0.5 text-sm font-medium ${statusCls}`}>
                            {status ?? "not checked"}
                        </span>
                    </div>
                    {account.conversionsLast7 !== null && (
                        <div className="mt-2 text-xs text-neutral-500">
                            Conversions (last 7d): {account.conversionsLast7}
                        </div>
                    )}
                </div>
                <div className="rounded-lg border border-neutral-200 bg-white p-5">
                    <div className="text-xs uppercase tracking-wide text-neutral-500">
                        Checked at
                    </div>
                    <div className="mt-2 text-base">{fmtDate(account.checkedAt)}</div>
                </div>
                <div className="rounded-lg border border-neutral-200 bg-white p-5">
                    <div className="text-xs uppercase tracking-wide text-neutral-500">Last log</div>
                    <div className="mt-2 text-base">{fmtDate(account.lastLogAt)}</div>
                </div>
            </div>

            <div>
                <h2 className="mb-3 text-lg font-semibold">Issues</h2>
                {account.issues.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-neutral-300 bg-white p-8 text-center text-neutral-500">
                        No issues for this account.
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
                        <table className="min-w-full text-sm">
                            <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500">
                                <tr>
                                    <th className="px-4 py-3">Campaign</th>
                                    <th className="px-4 py-3">Trigger</th>
                                    <th className="px-4 py-3 text-right">Last 7</th>
                                    <th className="px-4 py-3 text-right">Prev 7</th>
                                    <th className="px-4 py-3">Date</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-200">
                                {account.issues.map((i) => (
                                    <tr key={i.id}>
                                        <td className="px-4 py-3 text-neutral-700">
                                            {i.campaign_name}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                                                {TRIGGER_LABEL[i.trigger] ?? i.trigger}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right tabular-nums">
                                            {fmt(i.last_7_value)}
                                        </td>
                                        <td className="px-4 py-3 text-right tabular-nums">
                                            {fmt(i.prev_7_value)}
                                        </td>
                                        <td className="px-4 py-3 text-neutral-500">
                                            {fmtDate(i.detected_at)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
