import { randomUUID } from "crypto";
import type {
  SmtpAccount,
  InsertSmtpAccount,
  Recipient,
  InsertRecipient,
  Campaign,
  InsertCampaign,
  EmailQueueItem,
  LogEntry,
  Analytics,
  SmtpUsage,
} from "@shared/schema";

export interface IStorage {
  // SMTP Account methods
  getSmtpAccounts(): Promise<SmtpAccount[]>;
  getSmtpAccount(id: string): Promise<SmtpAccount | undefined>;
  createSmtpAccount(account: InsertSmtpAccount): Promise<SmtpAccount>;
  updateSmtpAccount(id: string, updates: Partial<SmtpAccount>): Promise<SmtpAccount | undefined>;
  deleteSmtpAccount(id: string): Promise<boolean>;

  // Recipient methods
  getRecipients(): Promise<Recipient[]>;
  getRecipient(id: string): Promise<Recipient | undefined>;
  createRecipient(recipient: InsertRecipient): Promise<Recipient>;
  createRecipients(recipients: InsertRecipient[]): Promise<Recipient[]>;
  clearRecipients(): Promise<void>;

  // Campaign methods
  getCampaign(id: string): Promise<Campaign | undefined>;
  getActiveCampaign(): Promise<Campaign | undefined>;
  createCampaign(campaign: InsertCampaign): Promise<Campaign>;
  updateCampaign(id: string, updates: Partial<Campaign>): Promise<Campaign | undefined>;

  // Email Queue methods
  getQueueItems(): Promise<EmailQueueItem[]>;
  getQueueItem(id: string): Promise<EmailQueueItem | undefined>;
  createQueueItem(item: Omit<EmailQueueItem, "id">): Promise<EmailQueueItem>;
  updateQueueItem(id: string, updates: Partial<EmailQueueItem>): Promise<EmailQueueItem | undefined>;
  getQueueItemsByStatus(status: EmailQueueItem["status"]): Promise<EmailQueueItem[]>;

  // Log methods
  getLogs(): Promise<LogEntry[]>;
  getRecentLogs(limit: number): Promise<LogEntry[]>;
  createLog(log: Omit<LogEntry, "id">): Promise<LogEntry>;

  // Analytics methods
  getAnalytics(): Promise<Analytics>;

  // SMTP Usage methods
  getSmtpUsage(accountId: string): Promise<SmtpUsage | undefined>;
  updateSmtpUsage(accountId: string, usage: SmtpUsage): Promise<void>;
  getAllSmtpUsage(): Promise<Map<string, SmtpUsage>>;
}

export class MemStorage implements IStorage {
  private smtpAccounts: Map<string, SmtpAccount>;
  private recipients: Map<string, Recipient>;
  private campaigns: Map<string, Campaign>;
  private queueItems: Map<string, EmailQueueItem>;
  private logs: Map<string, LogEntry>;
  private smtpUsage: Map<string, SmtpUsage>;
  private activeCampaignId: string | null = null;

  constructor() {
    this.smtpAccounts = new Map();
    this.recipients = new Map();
    this.campaigns = new Map();
    this.queueItems = new Map();
    this.logs = new Map();
    this.smtpUsage = new Map();
  }

  // SMTP Account methods
  async getSmtpAccounts(): Promise<SmtpAccount[]> {
    return Array.from(this.smtpAccounts.values());
  }

  async getSmtpAccount(id: string): Promise<SmtpAccount | undefined> {
    return this.smtpAccounts.get(id);
  }

  async createSmtpAccount(account: InsertSmtpAccount): Promise<SmtpAccount> {
    const id = randomUUID();
    const now = new Date();
    const smtpAccount: SmtpAccount = {
      ...account,
      id,
      status: "active",
      createdAt: now,
      password: account.password.replace(/\s/g, ""), // Remove spaces from app password
    };
    this.smtpAccounts.set(id, smtpAccount);

    // Initialize usage tracking
    const today = now.toISOString().split("T")[0];
    const currentHour = now.getHours();
    this.smtpUsage.set(id, {
      accountId: id,
      daily: { date: today, count: 0 },
      hourly: { hour: currentHour, count: 0 },
      totalSent: 0,
    });

    return smtpAccount;
  }

  async updateSmtpAccount(id: string, updates: Partial<SmtpAccount>): Promise<SmtpAccount | undefined> {
    const account = this.smtpAccounts.get(id);
    if (!account) return undefined;

    const updated = { ...account, ...updates };
    this.smtpAccounts.set(id, updated);
    return updated;
  }

  async deleteSmtpAccount(id: string): Promise<boolean> {
    const deleted = this.smtpAccounts.delete(id);
    if (deleted) {
      this.smtpUsage.delete(id);
    }
    return deleted;
  }

  // Recipient methods
  async getRecipients(): Promise<Recipient[]> {
    return Array.from(this.recipients.values());
  }

  async getRecipient(id: string): Promise<Recipient | undefined> {
    return this.recipients.get(id);
  }

  async createRecipient(recipient: InsertRecipient): Promise<Recipient> {
    const id = randomUUID();
    const rec: Recipient = {
      ...recipient,
      id,
      uploadedAt: new Date(),
    };
    this.recipients.set(id, rec);
    return rec;
  }

  async createRecipients(recipients: InsertRecipient[]): Promise<Recipient[]> {
    const created: Recipient[] = [];
    for (const recipient of recipients) {
      const rec = await this.createRecipient(recipient);
      created.push(rec);
    }
    return created;
  }

  async clearRecipients(): Promise<void> {
    this.recipients.clear();
  }

  // Campaign methods
  async getCampaign(id: string): Promise<Campaign | undefined> {
    return this.campaigns.get(id);
  }

  async getActiveCampaign(): Promise<Campaign | undefined> {
    if (!this.activeCampaignId) return undefined;
    return this.campaigns.get(this.activeCampaignId);
  }

  async createCampaign(campaign: InsertCampaign): Promise<Campaign> {
    const id = randomUUID();
    const recipients = await this.getRecipients();
    const recipientIds = recipients.map((r) => r.id);

    const camp: Campaign = {
      ...campaign,
      id,
      recipientIds,
      status: "draft",
      stats: {
        totalSent: 0,
        successful: 0,
        failed: 0,
        pending: recipientIds.length,
      },
      config: campaign.config || {
        delayBetweenEmails: 1000,
        emailsPerBatch: 50,
        batchDelay: 15000,
        maxRetries: 3,
        retryDelay: 5000,
      },
    };
    this.campaigns.set(id, camp);
    return camp;
  }

  async updateCampaign(id: string, updates: Partial<Campaign>): Promise<Campaign | undefined> {
    const campaign = this.campaigns.get(id);
    if (!campaign) return undefined;

    const updated = { ...campaign, ...updates };
    this.campaigns.set(id, updated);

    if (updates.status === "running") {
      this.activeCampaignId = id;
    } else if (updates.status === "completed" || updates.status === "failed") {
      this.activeCampaignId = null;
    }

    return updated;
  }

  // Email Queue methods
  async getQueueItems(): Promise<EmailQueueItem[]> {
    return Array.from(this.queueItems.values());
  }

  async getQueueItem(id: string): Promise<EmailQueueItem | undefined> {
    return this.queueItems.get(id);
  }

  async createQueueItem(item: Omit<EmailQueueItem, "id">): Promise<EmailQueueItem> {
    const id = randomUUID();
    const queueItem: EmailQueueItem = { ...item, id };
    this.queueItems.set(id, queueItem);
    return queueItem;
  }

  async updateQueueItem(id: string, updates: Partial<EmailQueueItem>): Promise<EmailQueueItem | undefined> {
    const item = this.queueItems.get(id);
    if (!item) return undefined;

    const updated = { ...item, ...updates };
    this.queueItems.set(id, updated);
    return updated;
  }

  async getQueueItemsByStatus(status: EmailQueueItem["status"]): Promise<EmailQueueItem[]> {
    return Array.from(this.queueItems.values()).filter((item) => item.status === status);
  }

  // Log methods
  async getLogs(): Promise<LogEntry[]> {
    return Array.from(this.logs.values()).sort(
      (a, b) => b.timestamp.getTime() - a.timestamp.getTime()
    );
  }

  async getRecentLogs(limit: number): Promise<LogEntry[]> {
    const logs = await this.getLogs();
    return logs.slice(0, limit);
  }

  async createLog(log: Omit<LogEntry, "id">): Promise<LogEntry> {
    const id = randomUUID();
    const logEntry: LogEntry = { ...log, id };
    this.logs.set(id, logEntry);
    return logEntry;
  }

  // Analytics methods
  async getAnalytics(): Promise<Analytics> {
    const logs = await this.getLogs();
    const accounts = await this.getSmtpAccounts();
    const queueItems = await this.getQueueItems();

    const totalSent = logs.filter((l) => l.status === "sent").length;
    const failed = logs.filter((l) => l.status === "failed").length;
    const retries = logs.filter((l) => l.status === "retry").length;
    const pending = queueItems.filter((q) => q.status === "pending").length;
    const successful = totalSent;
    const successRate = totalSent + failed > 0 ? (successful / (totalSent + failed)) * 100 : 0;

    const accountUsage = await Promise.all(
      accounts.map(async (account) => {
        const usage = this.smtpUsage.get(account.id);
        const accountLogs = logs.filter((l) => l.smtpAccountId === account.id);

        const dailyUsage = usage?.daily.count || 0;
        const hourlyUsage = usage?.hourly.count || 0;
        const dailyPercent = (dailyUsage / account.dailyLimit) * 100;

        let status: "active" | "disabled" | "error" | "near-limit" = account.status as any;
        if (account.status === "active" && dailyPercent >= 90) {
          status = "near-limit";
        }

        return {
          accountId: account.id,
          accountName: account.name,
          sent: accountLogs.filter((l) => l.status === "sent").length,
          dailyUsage,
          dailyLimit: account.dailyLimit,
          hourlyUsage,
          hourlyLimit: account.hourlyLimit,
          status,
        };
      })
    );

    // Generate send rate history (last 12 data points)
    const now = new Date();
    const sendRateHistory = Array.from({ length: 12 }, (_, i) => {
      const timestamp = new Date(now.getTime() - (11 - i) * 5 * 60 * 1000); // 5-minute intervals
      const logsInInterval = logs.filter((log) => {
        const logTime = new Date(log.timestamp);
        return logTime >= timestamp && logTime < new Date(timestamp.getTime() + 5 * 60 * 1000);
      });
      return {
        timestamp,
        sent: logsInInterval.filter((l) => l.status === "sent").length,
        rate: logsInInterval.length / 5, // emails per minute
      };
    });

    return {
      totalSent,
      successful,
      failed,
      pending,
      retries,
      successRate,
      accountUsage,
      sendRateHistory,
    };
  }

  // SMTP Usage methods
  async getSmtpUsage(accountId: string): Promise<SmtpUsage | undefined> {
    return this.smtpUsage.get(accountId);
  }

  async updateSmtpUsage(accountId: string, usage: SmtpUsage): Promise<void> {
    this.smtpUsage.set(accountId, usage);
  }

  async getAllSmtpUsage(): Promise<Map<string, SmtpUsage>> {
    return new Map(this.smtpUsage);
  }
}

export const storage = new MemStorage();
