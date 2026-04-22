import { prisma } from "./prisma";

export type DashboardStats = {
    totalAccounts: number;
    passed: number;
    failed: number;
    issues: number;
    lastCheckedAt: Date | null;
};

async function latestChecksByAccount() {
    return prisma.account_checks.findMany({
        orderBy: { checked_at: "desc" },
        distinct: ["account_id"],
        select: { account_id: true, status: true, checked_at: true },
    });
}

type LatestCheckStatusCount = {
    status: string;
    count: bigint;
};

async function latestCheckStatusCounts() {
    return prisma.$queryRaw<LatestCheckStatusCount[]>`
        SELECT status, COUNT(*) AS count
        FROM (
            SELECT DISTINCT ON (account_id) status
            FROM account_checks
            ORDER BY account_id, checked_at DESC
        ) latest
        GROUP BY status
    `;
}

export async function getDashboardStats(): Promise<DashboardStats> {
    const [totalAccounts, statusCounts, issues, lastLog] = await Promise.all([
        prisma.accounts.count(),
        latestCheckStatusCounts(),
        prisma.campaign_issues.count(),
        prisma.account_logs.findFirst({
            where: { type: "check_completed" },
            orderBy: { checked_at: "desc" },
            select: { checked_at: true },
        }),
    ]);

    const passed = Number(statusCounts.find((r) => r.status === "passed")?.count ?? 0);
    const failed = Number(statusCounts.find((r) => r.status === "failed")?.count ?? 0);

    return {
        totalAccounts,
        passed,
        failed,
        issues,
        lastCheckedAt: lastLog?.checked_at ?? null,
    };
}

export type IssueRow = {
    id: string;
    account_id: string;
    account_name: string;
    campaign_id: string;
    campaign_name: string;
    trigger: string;
    last_7_value: number;
    prev_7_value: number;
    detected_at: Date;
};

export async function listIssues(accountId?: bigint): Promise<IssueRow[]> {
    const issues = await prisma.campaign_issues.findMany({
        where: accountId ? { account_id: accountId } : undefined,
        orderBy: { detected_at: "desc" },
        take: 500,
    });

    const accountIds = Array.from(new Set(issues.map((i) => i.account_id)));
    const accounts = accountIds.length
        ? await prisma.accounts.findMany({
              where: { id: { in: accountIds } },
              select: { id: true, name: true },
          })
        : [];
    const nameById = new Map(accounts.map((a) => [a.id.toString(), a.name]));

    return issues.map((i) => ({
        id: i.id.toString(),
        account_id: i.account_id.toString(),
        account_name: nameById.get(i.account_id.toString()) ?? i.account_id.toString(),
        campaign_id: i.campaign_id.toString(),
        campaign_name: i.campaign_name,
        trigger: i.trigger,
        last_7_value: Number(i.last_7_value),
        prev_7_value: Number(i.prev_7_value),
        detected_at: i.detected_at,
    }));
}

export async function listAccounts() {
    const accounts = await prisma.accounts.findMany({
        orderBy: { name: "asc" },
    });
    const checks = await latestChecksByAccount();
    const checkById = new Map(checks.map((c) => [c.account_id.toString(), c]));
    return accounts.map((a) => ({
        id: a.id.toString(),
        name: a.name,
        status: checkById.get(a.id.toString())?.status ?? null,
        checkedAt: checkById.get(a.id.toString())?.checked_at ?? null,
    }));
}

export async function getAccountDetails(accountId: bigint) {
    const [account, lastCheck, lastLog, issues] = await Promise.all([
        prisma.accounts.findUnique({ where: { id: accountId } }),
        prisma.account_checks.findFirst({
            where: { account_id: accountId },
            orderBy: { checked_at: "desc" },
        }),
        prisma.account_logs.findFirst({
            where: { account_id: accountId },
            orderBy: { checked_at: "desc" },
        }),
        listIssues(accountId),
    ]);

    if (!account) return null;
    return {
        id: account.id.toString(),
        name: account.name,
        status: lastCheck?.status ?? null,
        conversionsLast7: lastCheck?.conversions_last_7 ?? null,
        checkedAt: lastCheck?.checked_at ?? null,
        lastLogAt: lastLog?.checked_at ?? null,
        issues,
    };
}
