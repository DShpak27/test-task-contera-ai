import { prisma } from "./prisma";

export type DashboardStats = {
    totalAccounts: number;
    passed: number;
    failed: number;
    issues: number;
    lastCheckedAt: Date | null;
};

async function latestChecksByAccount() {
    return prisma.accountCheck.findMany({
        orderBy: { checkedAt: "desc" },
        distinct: ["accountId"],
        select: { accountId: true, status: true, checkedAt: true },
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
        prisma.account.count(),
        latestCheckStatusCounts(),
        prisma.campaignIssue.count(),
        prisma.accountLog.findFirst({
            where: { type: "check_completed" },
            orderBy: { checkedAt: "desc" },
            select: { checkedAt: true },
        }),
    ]);

    const passed = Number(statusCounts.find((r) => r.status === "passed")?.count ?? 0);
    const failed = Number(statusCounts.find((r) => r.status === "failed")?.count ?? 0);

    return {
        totalAccounts,
        passed,
        failed,
        issues,
        lastCheckedAt: lastLog?.checkedAt ?? null,
    };
}

export type IssueRow = {
    id: string;
    accountId: string;
    accountName: string;
    campaignId: string;
    campaignName: string;
    trigger: string;
    last7Value: number;
    prev7Value: number;
    detectedAt: Date;
};

export async function listIssues(accountId?: bigint): Promise<IssueRow[]> {
    const issues = await prisma.campaignIssue.findMany({
        where: accountId ? { accountId } : undefined,
        orderBy: { detectedAt: "desc" },
        take: 500,
    });

    const accountIds = Array.from(new Set(issues.map((i) => i.accountId)));
    const accounts = accountIds.length
        ? await prisma.account.findMany({
              where: { id: { in: accountIds } },
              select: { id: true, name: true },
          })
        : [];
    const nameById = new Map(accounts.map((a) => [a.id.toString(), a.name]));

    return issues.map((i) => ({
        id: i.id.toString(),
        accountId: i.accountId.toString(),
        accountName: nameById.get(i.accountId.toString()) ?? i.accountId.toString(),
        campaignId: i.campaignId.toString(),
        campaignName: i.campaignName,
        trigger: i.trigger,
        last7Value: Number(i.last7Value),
        prev7Value: Number(i.prev7Value),
        detectedAt: i.detectedAt,
    }));
}

export async function listAccounts() {
    const accounts = await prisma.account.findMany({
        orderBy: { name: "asc" },
    });
    const checks = await latestChecksByAccount();
    const checkById = new Map(checks.map((c) => [c.accountId.toString(), c]));
    return accounts.map((a) => ({
        id: a.id.toString(),
        name: a.name,
        status: checkById.get(a.id.toString())?.status ?? null,
        checkedAt: checkById.get(a.id.toString())?.checkedAt ?? null,
    }));
}

export async function getAccountDetails(accountId: bigint) {
    const [account, lastCheck, lastLog, issues] = await Promise.all([
        prisma.account.findUnique({ where: { id: accountId } }),
        prisma.accountCheck.findFirst({
            where: { accountId },
            orderBy: { checkedAt: "desc" },
        }),
        prisma.accountLog.findFirst({
            where: { accountId },
            orderBy: { checkedAt: "desc" },
        }),
        listIssues(accountId),
    ]);

    if (!account) return null;
    return {
        id: account.id.toString(),
        name: account.name,
        status: lastCheck?.status ?? null,
        conversionsLast7: lastCheck?.conversionsLast7 ?? null,
        checkedAt: lastCheck?.checkedAt ?? null,
        lastLogAt: lastLog?.checkedAt ?? null,
        issues,
    };
}
