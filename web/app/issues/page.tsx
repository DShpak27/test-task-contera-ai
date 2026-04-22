import Link from "next/link";
import { listIssues } from "@/lib/queries";

export const dynamic = "force-dynamic";

const TRIGGER_LABEL: Record<string, string> = {
    ctr_decreased: "CTR decreased",
    impressions_decreased: "Impressions decreased",
    avg_cpc_increased: "Avg CPC increased",
    conversions_decreased: "Conversions decreased",
    cost_per_conv_increased: "Cost per conversion increased",
};

function fmt(n: number): string {
    return Number.isInteger(n) ? String(n) : n.toFixed(4);
}

export default async function IssuesPage() {
    const issues = await listIssues();

    if (issues.length === 0) {
        return (
            <div className="space-y-4">
                <h1 className="text-2xl font-semibold">Issues</h1>
                <div className="rounded-lg border border-dashed border-neutral-300 bg-white p-12 text-center text-neutral-500">
                    No issues found yet. Run a check from the dashboard.
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <h1 className="text-2xl font-semibold">Issues</h1>
            <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
                <table className="min-w-full text-sm">
                    <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500">
                        <tr>
                            <th className="px-4 py-3">Account</th>
                            <th className="px-4 py-3">Campaign</th>
                            <th className="px-4 py-3">Trigger</th>
                            <th className="px-4 py-3 text-right">Last 7</th>
                            <th className="px-4 py-3 text-right">Prev 7</th>
                            <th className="px-4 py-3">Date</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200">
                        {issues.map((i) => (
                            <tr key={i.id}>
                                <td className="px-4 py-3">
                                    <Link
                                        href={`/accounts/${i.account_id}`}
                                        className="text-neutral-900 underline-offset-2 hover:underline"
                                    >
                                        {i.account_name}
                                    </Link>
                                </td>
                                <td className="px-4 py-3 text-neutral-700">{i.campaign_name}</td>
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
                                    {new Intl.DateTimeFormat("en-GB", {
                                        dateStyle: "medium",
                                        timeStyle: "short",
                                    }).format(i.detected_at)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
