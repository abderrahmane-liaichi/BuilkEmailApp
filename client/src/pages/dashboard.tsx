import { MetricCard } from "@/components/metric-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CheckCircle,
  XCircle,
  Clock,
  TrendingUp,
  Activity,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { Analytics, LogEntry } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function Dashboard() {
  const { data: analytics } = useQuery<Analytics>({
    queryKey: ["/api/analytics"],
  });

  const { data: recentLogs } = useQuery<LogEntry[]>({
    queryKey: ["/api/logs/recent"],
  });

  const stats = {
    totalSent: analytics?.totalSent || 0,
    successRate: analytics?.successRate || 0,
    failed: analytics?.failed || 0,
    pending: analytics?.pending || 0,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold" data-testid="heading-dashboard">
          Dashboard
        </h1>
        <p className="text-muted-foreground mt-2">
          Real-time overview of your email campaigns and SMTP account status
        </p>
      </div>

      <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total Sent"
          value={stats.totalSent.toLocaleString()}
          icon={Activity}
          colorClass="text-primary"
          testId="metric-total-sent"
        />
        <MetricCard
          title="Success Rate"
          value={`${stats.successRate.toFixed(1)}%`}
          icon={TrendingUp}
          colorClass="text-success"
          testId="metric-success-rate"
        />
        <MetricCard
          title="Failed"
          value={stats.failed.toLocaleString()}
          icon={XCircle}
          colorClass="text-error"
          testId="metric-failed"
        />
        <MetricCard
          title="Pending"
          value={stats.pending.toLocaleString()}
          icon={Clock}
          colorClass="text-warning"
          testId="metric-pending"
        />
      </div>

      <div className="grid gap-6 grid-cols-1 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Active SMTP Accounts</CardTitle>
          </CardHeader>
          <CardContent>
            {analytics?.accountUsage && analytics.accountUsage.length > 0 ? (
              <div className="space-y-3">
                {analytics.accountUsage.slice(0, 5).map((account) => (
                  <div
                    key={account.accountId}
                    className="flex items-center justify-between p-3 rounded-md border border-border"
                    data-testid={`account-status-${account.accountId}`}
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className={`h-2 w-2 rounded-full ${
                        account.status === "active"
                          ? "bg-success"
                          : account.status === "near-limit"
                          ? "bg-warning"
                          : account.status === "error"
                          ? "bg-error"
                          : "bg-muted-foreground"
                      }`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {account.accountName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {account.sent} sent today
                        </p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="shrink-0">
                      {account.dailyUsage}/{account.dailyLimit}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p>No SMTP accounts configured</p>
                <p className="text-sm mt-1">Add an account to get started</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {recentLogs && recentLogs.length > 0 ? (
              <div className="space-y-2">
                {recentLogs.slice(0, 10).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center gap-3 p-2 rounded-md border border-border text-sm"
                    data-testid={`log-entry-${log.id}`}
                  >
                    {log.status === "sent" ? (
                      <CheckCircle className="h-4 w-4 text-success shrink-0" />
                    ) : log.status === "failed" ? (
                      <XCircle className="h-4 w-4 text-error shrink-0" />
                    ) : (
                      <Clock className="h-4 w-4 text-warning shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="truncate">{log.recipient}</p>
                      <p className="text-xs text-muted-foreground">
                        {log.smtpAccountName} • {format(new Date(log.timestamp), "HH:mm:ss")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p>No activity yet</p>
                <p className="text-sm mt-1">Start a campaign to see logs</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
