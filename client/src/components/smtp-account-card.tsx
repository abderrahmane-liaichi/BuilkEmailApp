import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, XCircle, AlertCircle, Trash2, TestTube2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SmtpAccount } from "@shared/schema";

interface SmtpAccountCardProps {
  account: SmtpAccount & {
    dailyUsage?: number;
    hourlyUsage?: number;
  };
  onTest: (id: string) => void;
  onRemove: (id: string) => void;
  testId?: string;
}

export function SmtpAccountCard({ account, onTest, onRemove, testId }: SmtpAccountCardProps) {
  const dailyUsage = account.dailyUsage || 0;
  const hourlyUsage = account.hourlyUsage || 0;
  const dailyPercent = (dailyUsage / account.dailyLimit) * 100;
  const hourlyPercent = (hourlyUsage / account.hourlyLimit) * 100;

  const statusConfig = {
    active: {
      icon: CheckCircle,
      color: "text-success",
      bgColor: "bg-success/10",
      label: "Active",
    },
    disabled: {
      icon: XCircle,
      color: "text-muted-foreground",
      bgColor: "bg-muted",
      label: "Disabled",
    },
    error: {
      icon: AlertCircle,
      color: "text-error",
      bgColor: "bg-error/10",
      label: "Error",
    },
  };

  const config = statusConfig[account.status];
  const StatusIcon = config.icon;

  return (
    <Card className="hover-elevate transition-shadow" data-testid={testId}>
      <CardHeader className="space-y-0 pb-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-base font-semibold truncate" data-testid={`${testId}-name`}>
              {account.name}
            </CardTitle>
            <p className="text-sm text-muted-foreground truncate mt-1" data-testid={`${testId}-email`}>
              {account.user}
            </p>
          </div>
          <Badge variant="secondary" className={cn("shrink-0", config.bgColor)}>
            <StatusIcon className={cn("h-3 w-3 mr-1", config.color)} />
            <span className={config.color}>{config.label}</span>
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {account.lastError && account.status === "error" && (
          <div className="p-3 rounded-md bg-error/10 border border-error/20">
            <p className="text-xs text-error font-medium">
              {account.lastError}
            </p>
          </div>
        )}
        
        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-muted-foreground">Daily Usage</span>
              <span className="font-medium tabular-nums" data-testid={`${testId}-daily-usage`}>
                {dailyUsage} / {account.dailyLimit}
              </span>
            </div>
            <Progress value={dailyPercent} className="h-2" data-testid={`${testId}-daily-progress`} />
          </div>
          
          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-muted-foreground">Hourly Usage</span>
              <span className="font-medium tabular-nums" data-testid={`${testId}-hourly-usage`}>
                {hourlyUsage} / {account.hourlyLimit}
              </span>
            </div>
            <Progress value={hourlyPercent} className="h-2" data-testid={`${testId}-hourly-progress`} />
          </div>
        </div>

        <div className="flex gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={() => onTest(account.id)}
            data-testid={`${testId}-test-button`}
          >
            <TestTube2 className="h-4 w-4 mr-2" />
            Test
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onRemove(account.id)}
            data-testid={`${testId}-remove-button`}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
