import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import { storage } from "./storage";
import type { SmtpAccount, EmailQueueItem, Campaign, Recipient } from "@shared/schema";
import { WebSocket } from "ws";

export class EmailService {
  private transporters: Map<string, Transporter> = new Map();
  private isRunning: boolean = false;
  private currentCampaignId: string | null = null;
  private wsClients: Set<WebSocket> = new Set();

  registerWebSocketClient(ws: WebSocket) {
    this.wsClients.add(ws);
    ws.on("close", () => {
      this.wsClients.delete(ws);
    });
  }

  private broadcastUpdate(message: any) {
    const data = JSON.stringify(message);
    this.wsClients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(data);
      }
    });
  }

  async testConnection(account: SmtpAccount): Promise<boolean> {
    try {
      const transporter = nodemailer.createTransport({
        host: account.host,
        port: account.port,
        secure: account.secure,
        auth: {
          user: account.user,
          pass: account.password,
        },
        tls: {
          rejectUnauthorized: false,
        },
      });

      await transporter.verify();
      return true;
    } catch (error) {
      throw new Error(`Connection test failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  private async getOrCreateTransporter(account: SmtpAccount): Promise<Transporter> {
    let transporter = this.transporters.get(account.id);
    
    if (!transporter) {
      transporter = nodemailer.createTransport({
        host: account.host,
        port: account.port,
        secure: account.secure,
        auth: {
          user: account.user,
          pass: account.password,
        },
        tls: {
          rejectUnauthorized: false,
        },
      });
      this.transporters.set(account.id, transporter);
    }

    return transporter;
  }

  private async getNextAvailableAccount(): Promise<SmtpAccount | null> {
    const accounts = await storage.getSmtpAccounts();
    const activeAccounts = accounts.filter((acc) => acc.status === "active");

    if (activeAccounts.length === 0) return null;

    const now = new Date();
    const today = now.toISOString().split("T")[0];
    const currentHour = now.getHours();

    for (const account of activeAccounts) {
      const usage = await storage.getSmtpUsage(account.id);
      if (!usage) continue;

      // Reset daily count if it's a new day
      if (usage.daily.date !== today) {
        usage.daily = { date: today, count: 0 };
        await storage.updateSmtpUsage(account.id, usage);
      }

      // Reset hourly count if it's a new hour
      if (usage.hourly.hour !== currentHour) {
        usage.hourly = { hour: currentHour, count: 0 };
        await storage.updateSmtpUsage(account.id, usage);
      }

      // Check if account has capacity
      if (
        usage.daily.count < account.dailyLimit &&
        usage.hourly.count < account.hourlyLimit
      ) {
        return account;
      }
    }

    return null;
  }

  private async updateAccountUsage(accountId: string, success: boolean) {
    const usage = await storage.getSmtpUsage(accountId);
    if (!usage) return;

    if (success) {
      usage.daily.count++;
      usage.hourly.count++;
      usage.totalSent++;
      await storage.updateSmtpUsage(accountId, usage);
    }
  }

  private async sendSingleEmail(
    recipient: Recipient,
    campaign: Campaign,
    account: SmtpAccount,
    queueItem: EmailQueueItem
  ): Promise<void> {
    try {
      await storage.updateQueueItem(queueItem.id, {
        status: "sending",
        smtpAccountId: account.id,
      });

      const transporter = await this.getOrCreateTransporter(account);

      // Replace personalization placeholders
      let personalizedTemplate = campaign.template;
      personalizedTemplate = personalizedTemplate.replace(/\{\{email\}\}/g, recipient.email);
      personalizedTemplate = personalizedTemplate.replace(/\{\{name\}\}/g, recipient.name || recipient.email);

      if (recipient.customFields) {
        Object.entries(recipient.customFields).forEach(([key, value]) => {
          personalizedTemplate = personalizedTemplate.replace(
            new RegExp(`\\{\\{${key}\\}\\}`, "g"),
            value
          );
        });
      }

      await transporter.sendMail({
        from: `"${campaign.senderName}" <${account.user}>`,
        to: recipient.email,
        subject: campaign.subject,
        html: personalizedTemplate,
      });

      // Success - update queue item and log
      await storage.updateQueueItem(queueItem.id, {
        status: "sent",
        sentAt: new Date(),
      });

      await storage.updateSmtpAccount(account.id, {
        status: "active",
        lastError: undefined,
      });

      await storage.createLog({
        timestamp: new Date(),
        campaignId: campaign.id,
        smtpAccountId: account.id,
        smtpAccountName: account.name,
        recipient: recipient.email,
        status: "sent",
        attempt: queueItem.attempts + 1,
      });

      await this.updateAccountUsage(account.id, true);

      // Update campaign stats
      const currentCampaign = await storage.getCampaign(campaign.id);
      if (currentCampaign?.stats) {
        await storage.updateCampaign(campaign.id, {
          stats: {
            ...currentCampaign.stats,
            totalSent: currentCampaign.stats.totalSent + 1,
            successful: currentCampaign.stats.successful + 1,
            pending: currentCampaign.stats.pending - 1,
          },
        });
      }

      // Broadcast update via WebSocket
      this.broadcastUpdate({
        type: "log-entry",
        data: {
          timestamp: new Date(),
          smtpAccountId: account.id,
          smtpAccountName: account.name,
          recipient: recipient.email,
          status: "sent",
        },
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";

      // Check if we should retry
      const maxRetries = campaign.config?.maxRetries || 3;
      const shouldRetry = queueItem.attempts < maxRetries;

      if (shouldRetry) {
        await storage.updateQueueItem(queueItem.id, {
          status: "retry",
          attempts: queueItem.attempts + 1,
          lastAttempt: new Date(),
          error: errorMessage,
        });

        await storage.createLog({
          timestamp: new Date(),
          campaignId: campaign.id,
          smtpAccountId: account.id,
          smtpAccountName: account.name,
          recipient: recipient.email,
          status: "retry",
          error: errorMessage,
          attempt: queueItem.attempts + 1,
        });
      } else {
        await storage.updateQueueItem(queueItem.id, {
          status: "failed",
          error: errorMessage,
        });

        await storage.updateSmtpAccount(account.id, {
          status: "error",
          lastError: errorMessage,
        });

        await storage.createLog({
          timestamp: new Date(),
          campaignId: campaign.id,
          smtpAccountId: account.id,
          smtpAccountName: account.name,
          recipient: recipient.email,
          status: "failed",
          error: errorMessage,
          attempt: queueItem.attempts + 1,
        });

        // Update campaign stats
        const currentCampaign = await storage.getCampaign(campaign.id);
        if (currentCampaign?.stats) {
          await storage.updateCampaign(campaign.id, {
            stats: {
              ...currentCampaign.stats,
              totalSent: currentCampaign.stats.totalSent + 1,
              failed: currentCampaign.stats.failed + 1,
              pending: currentCampaign.stats.pending - 1,
            },
          });
        }

        // Broadcast update via WebSocket
        this.broadcastUpdate({
          type: "log-entry",
          data: {
            timestamp: new Date(),
            smtpAccountId: account.id,
            smtpAccountName: account.name,
            recipient: recipient.email,
            status: "failed",
            error: errorMessage,
          },
        });
      }

      throw error;
    }
  }

  async startCampaign(campaignId: string): Promise<void> {
    if (this.isRunning) {
      throw new Error("A campaign is already running");
    }

    const campaign = await storage.getCampaign(campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    const recipients = await Promise.all(
      campaign.recipientIds.map((id) => storage.getRecipient(id))
    );
    const validRecipients = recipients.filter((r): r is Recipient => r !== undefined);

    if (validRecipients.length === 0) {
      throw new Error("No recipients found");
    }

    // Create queue items for all recipients
    for (const recipient of validRecipients) {
      await storage.createQueueItem({
        recipientId: recipient.id,
        campaignId: campaign.id,
        status: "pending",
        attempts: 0,
      });
    }

    await storage.updateCampaign(campaignId, {
      status: "running",
      startedAt: new Date(),
    });

    this.isRunning = true;
    this.currentCampaignId = campaignId;

    // Start processing queue in background
    this.processQueue().catch(console.error);
  }

  async stopCampaign(): Promise<void> {
    this.isRunning = false;
    if (this.currentCampaignId) {
      await storage.updateCampaign(this.currentCampaignId, {
        status: "paused",
      });
      this.currentCampaignId = null;
    }
  }

  private async processQueue(): Promise<void> {
    if (!this.currentCampaignId || !this.isRunning) return;

    const campaign = await storage.getCampaign(this.currentCampaignId);
    if (!campaign) return;

    const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    const delayBetweenEmails = campaign.config?.delayBetweenEmails || 1000;
    const batchSize = campaign.config?.emailsPerBatch || 50;
    const batchDelay = campaign.config?.batchDelay || 15000;

    let emailsSentInBatch = 0;

    while (this.isRunning && this.currentCampaignId === campaign.id) {
      // Get pending queue items
      const pendingItems = await storage.getQueueItemsByStatus("pending");
      const retryItems = await storage.getQueueItemsByStatus("retry");
      const allItems = [...pendingItems, ...retryItems];

      if (allItems.length === 0) {
        // Campaign complete
        await storage.updateCampaign(campaign.id, {
          status: "completed",
          completedAt: new Date(),
        });
        this.isRunning = false;
        this.currentCampaignId = null;
        break;
      }

      const queueItem = allItems[0];
      const recipient = await storage.getRecipient(queueItem.recipientId);
      if (!recipient) {
        await storage.updateQueueItem(queueItem.id, { status: "failed", error: "Recipient not found" });
        continue;
      }

      // Get available SMTP account
      const account = await this.getNextAvailableAccount();
      if (!account) {
        console.log("No available SMTP accounts, waiting...");
        await delay(10000); // Wait 10 seconds before checking again
        continue;
      }

      try {
        await this.sendSingleEmail(recipient, campaign, account, queueItem);
        emailsSentInBatch++;

        // Batch delay
        if (emailsSentInBatch >= batchSize) {
          console.log(`Batch of ${batchSize} sent, waiting ${batchDelay}ms...`);
          await delay(batchDelay);
          emailsSentInBatch = 0;
        } else {
          await delay(delayBetweenEmails);
        }

        // Broadcast analytics update
        const analytics = await storage.getAnalytics();
        this.broadcastUpdate({
          type: "analytics-update",
          data: analytics,
        });
      } catch (error) {
        console.error("Error sending email:", error);
        await delay(campaign.config?.retryDelay || 5000);
      }
    }
  }
}

export const emailService = new EmailService();
