import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus, AlertCircle } from "lucide-react";
import { SmtpAccountCard } from "@/components/smtp-account-card";
import { AddSmtpModal } from "@/components/add-smtp-modal";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { SmtpAccount, InsertSmtpAccount, Analytics } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function SmtpAccounts() {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const { toast } = useToast();

  const { data: accounts, isLoading } = useQuery<SmtpAccount[]>({
    queryKey: ["/api/smtp"],
  });

  const { data: analytics } = useQuery<Analytics>({
    queryKey: ["/api/analytics"],
  });

  const addMutation = useMutation({
    mutationFn: async (data: InsertSmtpAccount) => {
      return await apiRequest("POST", "/api/smtp", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/smtp"] });
      toast({
        title: "Success",
        description: "SMTP account added successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const testMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("POST", `/api/smtp/${id}/test`, {});
    },
    onSuccess: () => {
      toast({
        title: "Test Successful",
        description: "SMTP connection verified",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Test Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/smtp/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/smtp"] });
      toast({
        title: "Removed",
        description: "SMTP account removed successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const accountsWithUsage = accounts?.map((account) => {
    const usage = analytics?.accountUsage.find((u) => u.accountId === account.id);
    return {
      ...account,
      dailyUsage: usage?.dailyUsage || 0,
      hourlyUsage: usage?.hourlyUsage || 0,
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="heading-smtp-accounts">
            SMTP Accounts
          </h1>
          <p className="text-muted-foreground mt-2">
            Manage Gmail SMTP accounts for bulk email sending
          </p>
        </div>
        <Button onClick={() => setIsAddModalOpen(true)} data-testid="button-add-smtp">
          <Plus className="h-4 w-4 mr-2" />
          Add Account
        </Button>
      </div>

      <Alert className="border-warning/50 bg-warning/10">
        <AlertCircle className="h-4 w-4 text-warning" />
        <AlertTitle className="text-warning">Legal Notice</AlertTitle>
        <AlertDescription className="text-sm">
          <strong>Important:</strong> Only send emails to recipients who have explicitly opted in. Comply with CAN-SPAM Act, GDPR, and Gmail's Terms of Service. Unsolicited bulk email (spam) is illegal and can result in account suspension or legal action.
        </AlertDescription>
      </Alert>

      {isLoading ? (
        <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-64 rounded-md border border-border animate-pulse bg-muted"
            />
          ))}
        </div>
      ) : accountsWithUsage && accountsWithUsage.length > 0 ? (
        <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {accountsWithUsage.map((account) => (
            <SmtpAccountCard
              key={account.id}
              account={account}
              onTest={(id) => testMutation.mutate(id)}
              onRemove={(id) => removeMutation.mutate(id)}
              testId={`smtp-card-${account.id}`}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
            <Plus className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold mb-2">No SMTP Accounts</h3>
          <p className="text-muted-foreground mb-6 max-w-md">
            Add your first Gmail SMTP account to start sending bulk emails. Make sure to use an App Password.
          </p>
          <Button onClick={() => setIsAddModalOpen(true)} data-testid="button-add-first-smtp">
            <Plus className="h-4 w-4 mr-2" />
            Add First Account
          </Button>
        </div>
      )}

      <AddSmtpModal
        open={isAddModalOpen}
        onOpenChange={setIsAddModalOpen}
        onSubmit={(data) => addMutation.mutateAsync(data)}
        isLoading={addMutation.isPending}
      />
    </div>
  );
}
