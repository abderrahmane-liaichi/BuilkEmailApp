import { z } from "zod";

// SMTP Account Schema
export const smtpAccountSchema = z.object({
  id: z.string(),
  name: z.string().min(1, "Account name is required"),
  host: z.string().default("smtp.gmail.com"),
  port: z.number().int().positive().default(587),
  secure: z.boolean().default(false),
  user: z.string().email("Valid email address required"),
  password: z.string().min(1, "Password or app password required"),
  dailyLimit: z.number().int().positive().default(500),
  hourlyLimit: z.number().int().positive().default(100),
  status: z.enum(["active", "disabled", "error"]).default("active"),
  lastError: z.string().optional(),
  createdAt: z.date().optional(),
});

export const insertSmtpAccountSchema = smtpAccountSchema.omit({ 
  id: true,
  createdAt: true,
  status: true,
  lastError: true
}).extend({
  password: z.string().min(16, "Gmail App Password should be 16 characters"),
});

export type SmtpAccount = z.infer<typeof smtpAccountSchema>;
export type InsertSmtpAccount = z.infer<typeof insertSmtpAccountSchema>;

// Recipient Schema
export const recipientSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string().optional(),
  customFields: z.record(z.string()).optional(),
  uploadedAt: z.date().optional(),
});

export const insertRecipientSchema = recipientSchema.omit({
  id: true,
  uploadedAt: true,
});

export type Recipient = z.infer<typeof recipientSchema>;
export type InsertRecipient = z.infer<typeof insertRecipientSchema>;

// Campaign Schema
export const campaignSchema = z.object({
  id: z.string(),
  subject: z.string().min(1, "Subject is required"),
  senderName: z.string().min(1, "Sender name is required"),
  template: z.string().min(1, "Email template is required"),
  recipientIds: z.array(z.string()).min(1, "At least one recipient required"),
  status: z.enum(["draft", "running", "paused", "completed", "failed"]).default("draft"),
  startedAt: z.date().optional(),
  completedAt: z.date().optional(),
  stats: z.object({
    totalSent: z.number().default(0),
    successful: z.number().default(0),
    failed: z.number().default(0),
    pending: z.number().default(0),
  }).optional(),
  config: z.object({
    delayBetweenEmails: z.number().default(1000),
    emailsPerBatch: z.number().default(50),
    batchDelay: z.number().default(15000),
    maxRetries: z.number().default(3),
    retryDelay: z.number().default(5000),
  }).optional(),
});

export const insertCampaignSchema = campaignSchema.omit({
  id: true,
  status: true,
  startedAt: true,
  completedAt: true,
  stats: true,
}).partial({
  config: true,
});

export type Campaign = z.infer<typeof campaignSchema>;
export type InsertCampaign = z.infer<typeof insertCampaignSchema>;

// Email Queue Item Schema
export const emailQueueItemSchema = z.object({
  id: z.string(),
  recipientId: z.string(),
  campaignId: z.string(),
  status: z.enum(["pending", "sending", "sent", "failed", "retry"]).default("pending"),
  attempts: z.number().default(0),
  lastAttempt: z.date().optional(),
  error: z.string().optional(),
  smtpAccountId: z.string().optional(),
  sentAt: z.date().optional(),
});

export type EmailQueueItem = z.infer<typeof emailQueueItemSchema>;

// Log Entry Schema
export const logEntrySchema = z.object({
  id: z.string(),
  timestamp: z.date(),
  campaignId: z.string().optional(),
  smtpAccountId: z.string().optional(),
  smtpAccountName: z.string().optional(),
  recipient: z.string(),
  status: z.enum(["sent", "failed", "retry"]),
  error: z.string().optional(),
  attempt: z.number().default(1),
});

export type LogEntry = z.infer<typeof logEntrySchema>;

// Analytics Schema
export const analyticsSchema = z.object({
  totalSent: z.number().default(0),
  successful: z.number().default(0),
  failed: z.number().default(0),
  pending: z.number().default(0),
  retries: z.number().default(0),
  successRate: z.number().default(0),
  accountUsage: z.array(z.object({
    accountId: z.string(),
    accountName: z.string(),
    sent: z.number(),
    dailyUsage: z.number(),
    dailyLimit: z.number(),
    hourlyUsage: z.number(),
    hourlyLimit: z.number(),
    status: z.enum(["active", "disabled", "error", "near-limit"]),
  })),
  sendRateHistory: z.array(z.object({
    timestamp: z.date(),
    sent: z.number(),
    rate: z.number(),
  })),
});

export type Analytics = z.infer<typeof analyticsSchema>;

// SMTP Usage Tracking Schema
export const smtpUsageSchema = z.object({
  accountId: z.string(),
  daily: z.object({
    date: z.string(),
    count: z.number(),
  }),
  hourly: z.object({
    hour: z.number(),
    count: z.number(),
  }),
  totalSent: z.number(),
});

export type SmtpUsage = z.infer<typeof smtpUsageSchema>;

// WebSocket Message Types
export const wsMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("analytics-update"),
    data: analyticsSchema,
  }),
  z.object({
    type: z.literal("campaign-update"),
    data: campaignSchema,
  }),
  z.object({
    type: z.literal("log-entry"),
    data: logEntrySchema,
  }),
  z.object({
    type: z.literal("smtp-status"),
    data: z.object({
      accountId: z.string(),
      status: z.enum(["active", "disabled", "error", "near-limit"]),
      message: z.string().optional(),
    }),
  }),
]);

export type WsMessage = z.infer<typeof wsMessageSchema>;
