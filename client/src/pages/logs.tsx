import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import type { LogEntry } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle, RotateCw, Search } from "lucide-react";
import { format } from "date-fns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function LogsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: logs, isLoading } = useQuery<LogEntry[]>({
    queryKey: ["/api/logs"],
  });

  const filteredLogs = logs?.filter((log) => {
    const matchesSearch = search === "" || 
      log.recipient.toLowerCase().includes(search.toLowerCase()) ||
      log.smtpAccountName?.toLowerCase().includes(search.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || log.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const statusConfig = {
    sent: {
      icon: CheckCircle,
      color: "text-success",
      bg: "bg-success/10",
      label: "Sent",
    },
    failed: {
      icon: XCircle,
      color: "text-error",
      bg: "bg-error/10",
      label: "Failed",
    },
    retry: {
      icon: RotateCw,
      color: "text-warning",
      bg: "bg-warning/10",
      label: "Retry",
    },
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold" data-testid="heading-logs">
          Activity Logs
        </h1>
        <p className="text-muted-foreground mt-2">
          Complete history of email sending activity with detailed status information
        </p>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="flex gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by recipient or account..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
                data-testid="input-search-logs"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48" data-testid="select-status-filter">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="sent">Sent</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
                <SelectItem value="retry">Retry</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-16 rounded-md bg-muted animate-pulse" />
              ))}
            </div>
          ) : filteredLogs && filteredLogs.length > 0 ? (
            <div className="space-y-2">
              {filteredLogs.map((log) => {
                const config = statusConfig[log.status];
                const StatusIcon = config.icon;
                
                return (
                  <div
                    key={log.id}
                    className="flex items-center gap-4 p-4 rounded-md border border-border hover-elevate transition-all"
                    data-testid={`log-${log.id}`}
                  >
                    <div className={`p-2 rounded-full ${config.bg} shrink-0`}>
                      <StatusIcon className={`h-4 w-4 ${config.color}`} />
                    </div>
                    
                    <div className="flex-1 min-w-0 grid gap-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium truncate">{log.recipient}</p>
                        <Badge variant="secondary" className="shrink-0">
                          {config.label}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span>{log.smtpAccountName}</span>
                        <span>•</span>
                        <span>{format(new Date(log.timestamp), "MMM dd, yyyy HH:mm:ss")}</span>
                        {log.attempt > 1 && (
                          <>
                            <span>•</span>
                            <span>Attempt {log.attempt}</span>
                          </>
                        )}
                      </div>
                      {log.error && (
                        <p className="text-xs text-error bg-error/10 p-2 rounded mt-1">
                          {log.error}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                <Search className="h-8 w-8" />
              </div>
              <p className="font-medium">No logs found</p>
              <p className="text-sm mt-1">
                {search || statusFilter !== "all" 
                  ? "Try adjusting your filters" 
                  : "Start a campaign to see activity"}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
