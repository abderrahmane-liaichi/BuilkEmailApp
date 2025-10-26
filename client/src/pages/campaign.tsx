import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Campaign, Recipient } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { Play, Square, AlertCircle } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function CampaignPage() {
  const { toast } = useToast();
  const [subject, setSubject] = useState("This is a Test Campaign");
  const [senderName, setSenderName] = useState("Email Sender");
  const [template, setTemplate] = useState(`<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px; background: #f4f4f4; }
    .container { max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #667eea, #764ba2); color: white; padding: 30px; text-align: center; border-radius: 8px; margin-bottom: 20px; }
    .content { padding: 20px; }
    .footer { text-align: center; padding: 20px; font-size: 12px; color: #666; border-top: 1px solid #eee; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Hello {{name}}!</h1>
    </div>
    <div class="content">
      <p>This is a test email sent to {{email}}.</p>
      <p>If you received this, our bulk email system is working perfectly!</p>
    </div>
    <div class="footer">
      <p>&copy; 2024 Email Sender. All rights reserved.</p>
    </div>
  </div>
</body>
</html>`);

  const { data: recipients } = useQuery<Recipient[]>({
    queryKey: ["/api/recipients"],
  });

  const { data: activeCampaign } = useQuery<Campaign>({
    queryKey: ["/api/campaign/active"],
    refetchInterval: 2000,
  });

  const startMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/campaign/start", {
        subject,
        senderName,
        template,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaign/active"] });
      toast({
        title: "Campaign Started",
        description: "Email sending in progress",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to Start",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const stopMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/campaign/stop", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaign/active"] });
      toast({
        title: "Campaign Stopped",
        description: "Email sending paused",
      });
    },
  });

  const isRunning = activeCampaign?.status === "running";
  const stats = activeCampaign?.stats;
  const totalRecipients = recipients?.length || 0;
  const progress = stats ? ((stats.totalSent / totalRecipients) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold" data-testid="heading-campaign">
          Campaign Manager
        </h1>
        <p className="text-muted-foreground mt-2">
          Configure and manage your bulk email campaigns
        </p>
      </div>

      {totalRecipients === 0 && (
      <Alert className="border-warning/50 bg-warning/10">
        <AlertCircle className="h-4 w-4 !text-black" />
        <AlertDescription style={{ color: 'black' }}>
          No recipients loaded. Please upload a recipient list before starting a campaign.
        </AlertDescription>
      </Alert>
      )}

      {isRunning && stats && (
        <Card className="border-primary/50 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-success animate-pulse" />
              Campaign in Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Progress</span>
                <span className="font-medium tabular-nums" data-testid="text-campaign-progress">
                  {stats.totalSent} / {totalRecipients} ({progress.toFixed(1)}%)
                </span>
              </div>
              <Progress value={progress} className="h-2" data-testid="progress-campaign" />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-3 rounded-md bg-success/10">
                <p className="text-2xl font-bold text-success" data-testid="text-campaign-successful">
                  {stats.successful}
                </p>
                <p className="text-xs text-muted-foreground">Sent</p>
              </div>
              <div className="text-center p-3 rounded-md bg-error/10">
                <p className="text-2xl font-bold text-error" data-testid="text-campaign-failed">
                  {stats.failed}
                </p>
                <p className="text-xs text-muted-foreground">Failed</p>
              </div>
              <div className="text-center p-3 rounded-md bg-warning/10">
                <p className="text-2xl font-bold text-warning" data-testid="text-campaign-pending">
                  {stats.pending}
                </p>
                <p className="text-xs text-muted-foreground">Pending</p>
              </div>
            </div>

            <Button
              variant="destructive"
              className="w-full"
              onClick={() => stopMutation.mutate()}
              disabled={stopMutation.isPending}
              data-testid="button-stop-campaign"
            >
              <Square className="h-4 w-4 mr-2" />
              Stop Campaign
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Email Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="sender-name">Sender Name</Label>
              <Input
                id="sender-name"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Your Company"
                disabled={isRunning}
                data-testid="input-sender-name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="subject">Subject Line</Label>
              <Input
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Email subject"
                disabled={isRunning}
                data-testid="input-subject"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="template">HTML Template</Label>
              <Textarea
                id="template"
                value={template}
                onChange={(e) => setTemplate(e.target.value)}
                placeholder="HTML email template"
                className="font-mono text-sm min-h-96"
                disabled={isRunning}
                data-testid="textarea-template"
              />
              <p className="text-xs text-muted-foreground">
                Use placeholders: {"{"}{"{"} name {"}"}{"}"}, {"{"}{"{"} email {"}"}{"}"} for personalization
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Preview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="border border-border rounded-md overflow-hidden">
              <div className="bg-muted p-3 border-b border-border">
                <p className="text-sm">
                  <span className="text-muted-foreground">Subject:</span>{" "}
                  <span className="font-medium">{subject || "(No subject)"}</span>
                </p>
                <p className="text-sm">
                  <span className="text-muted-foreground">From:</span>{" "}
                  <span className="font-medium">{senderName || "(No sender)"}</span>
                </p>
              </div>
              <div 
                className="p-4 bg-background max-h-96 overflow-auto"
                dangerouslySetInnerHTML={{ 
                  __html: template
                    .replace(/\{\{name\}\}/g, "John Doe")
                    .replace(/\{\{email\}\}/g, "john@example.com")
                }}
                data-testid="preview-email"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold">Ready to Send</h3>
              <p className="text-sm text-muted-foreground">
                {totalRecipients} recipients • Subject: {subject}
              </p>
            </div>
            <Button
              size="lg"
              onClick={() => startMutation.mutate()}
              disabled={isRunning || totalRecipients === 0 || startMutation.isPending}
              data-testid="button-start-campaign"
            >
              <Play className="h-4 w-4 mr-2" />
              {isRunning ? "Campaign Running" : "Start Campaign"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
