import Link from "next/link";
import { listAccounts } from "@/lib/queries";

export const dynamic = "force-dynamic";

function StatusBadge({ status }: { status: string | null }) {
    if (!status) {
        return (
            <span className="rounded bg-neutral-100 px-2 py-0.5 text-xs text-neutral-600">
                not checked
            </span>
        );
    }
    const cls = status === "passed" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800";
    return <span className={`rounded px-2 py-0.5 text-xs font-medium ${cls}`}>{status}</span>;
}

export default async function AccountsPage() {
    const accounts = await listAccounts();
    return (
        <div className="space-y-4">
            <h1 className="text-2xl font-semibold">Accounts</h1>
            <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
                <table className="min-w-full text-sm">
                    <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500">
                        <tr>
                            <th className="px-4 py-3">Name</th>
                            <th className="px-4 py-3">ID</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3">Checked at</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200">
                        {accounts.map((a) => (
                            <tr key={a.id}>
                                <td className="px-4 py-3">
                                    <Link
                                        href={`/accounts/${a.id}`}
                                        className="font-medium text-neutral-900 underline-offset-2 hover:underline"
                                    >
                                        {a.name}
                                    </Link>
                                </td>
                                <td className="px-4 py-3 font-mono text-xs text-neutral-500">
                                    {a.id}
                                </td>
                                <td className="px-4 py-3">
                                    <StatusBadge status={a.status} />
                                </td>
                                <td className="px-4 py-3 text-neutral-500">
                                    {a.checkedAt
                                        ? new Intl.DateTimeFormat("en-GB", {
                                              dateStyle: "medium",
                                              timeStyle: "short",
                                          }).format(a.checkedAt)
                                        : "—"}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
