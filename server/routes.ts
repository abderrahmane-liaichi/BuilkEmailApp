import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { emailService } from "./email-service";
import multer from "multer";
import Papa from "papaparse";
import { insertSmtpAccountSchema, type InsertSmtpAccount, type InsertRecipient } from "@shared/schema";

const upload = multer({ storage: multer.memoryStorage() });

export async function registerRoutes(app: Express): Promise<Server> {
  // SMTP Account Routes
  app.get("/api/smtp", async (req, res) => {
    try {
      const accounts = await storage.getSmtpAccounts();
      // Don't send passwords to frontend
      const sanitized = accounts.map(({ password, ...rest }) => rest);
      res.json(sanitized);
    } catch (error) {
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to fetch accounts" });
    }
  });

  app.post("/api/smtp", async (req, res) => {
    try {
      const data = insertSmtpAccountSchema.parse(req.body);
      
      // Test connection before adding
      const testAccount = { ...data, id: "test", status: "active" as const };
      await emailService.testConnection(testAccount);

      const account = await storage.createSmtpAccount(data);
      const { password, ...sanitized } = account;
      res.json(sanitized);
    } catch (error) {
      res.status(400).json({ message: error instanceof Error ? error.message : "Failed to add account" });
    }
  });

  app.post("/api/smtp/:id/test", async (req, res) => {
    try {
      const account = await storage.getSmtpAccount(req.params.id);
      if (!account) {
        return res.status(404).json({ message: "Account not found" });
      }

      await emailService.testConnection(account);
      res.json({ success: true, message: "Connection successful" });
    } catch (error) {
      res.status(400).json({ message: error instanceof Error ? error.message : "Connection test failed" });
    }
  });

  app.delete("/api/smtp/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteSmtpAccount(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Account not found" });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to delete account" });
    }
  });

  // Recipient Routes
  app.get("/api/recipients", async (req, res) => {
    try {
      const recipients = await storage.getRecipients();
      res.json(recipients);
    } catch (error) {
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to fetch recipients" });
    }
  });

  app.post("/api/recipients/upload", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const fileContent = req.file.buffer.toString("utf-8");
      
      // Parse CSV or TXT (one email per line)
      let emails: string[] = [];
      
      if (req.file.originalname.endsWith(".csv")) {
        const parsed = Papa.parse<any>(fileContent, { header: true, skipEmptyLines: true });
        
        // Try to find email column
        const emailColumns = ["email", "Email", "EMAIL", "e-mail", "E-mail"];
        const emailColumn = emailColumns.find((col) => 
          parsed.data.length > 0 && col in parsed.data[0]
        );

        if (emailColumn) {
          emails = parsed.data.map((row) => row[emailColumn]).filter(Boolean);
        } else {
          // If no header found, assume first column is email
          const parsedNoHeader = Papa.parse<string[]>(fileContent, { skipEmptyLines: true });
          emails = parsedNoHeader.data.map((row) => row[0]).filter(Boolean);
        }
      } else {
        // TXT file - one email per line
        emails = fileContent.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
      }

      // Validate emails
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const validEmails = emails.filter((email) => emailRegex.test(email));

      if (validEmails.length === 0) {
        return res.status(400).json({ message: "No valid emails found in file" });
      }

      // Clear existing recipients and add new ones
      await storage.clearRecipients();
      
      const recipients: InsertRecipient[] = validEmails.map((email) => ({
        email,
        name: undefined,
        customFields: undefined,
      }));

      await storage.createRecipients(recipients);

      res.json({ count: validEmails.length, message: `Added ${validEmails.length} recipients` });
    } catch (error) {
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to upload recipients" });
    }
  });

  app.delete("/api/recipients", async (req, res) => {
    try {
      await storage.clearRecipients();
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to clear recipients" });
    }
  });

  // Campaign Routes
  app.get("/api/campaign/active", async (req, res) => {
    try {
      const campaign = await storage.getActiveCampaign();
      res.json(campaign || null);
    } catch (error) {
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to fetch campaign" });
    }
  });

  app.post("/api/campaign/start", async (req, res) => {
    try {
      const { subject, senderName, template } = req.body;

      if (!subject || !senderName || !template) {
        return res.status(400).json({ message: "Subject, sender name, and template are required" });
      }

      const recipients = await storage.getRecipients();
      if (recipients.length === 0) {
        return res.status(400).json({ message: "No recipients available" });
      }

      const accounts = await storage.getSmtpAccounts();
      if (accounts.length === 0) {
        return res.status(400).json({ message: "No SMTP accounts configured" });
      }

      const campaign = await storage.createCampaign({
        subject,
        senderName,
        template,
        recipientIds: [],
      });

      await emailService.startCampaign(campaign.id);

      res.json(campaign);
    } catch (error) {
      res.status(400).json({ message: error instanceof Error ? error.message : "Failed to start campaign" });
    }
  });

  app.post("/api/campaign/stop", async (req, res) => {
    try {
      await emailService.stopCampaign();
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to stop campaign" });
    }
  });

  // Analytics Routes
  app.get("/api/analytics", async (req, res) => {
    try {
      const analytics = await storage.getAnalytics();
      res.json(analytics);
    } catch (error) {
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to fetch analytics" });
    }
  });

  app.get("/api/analytics/export", async (req, res) => {
    try {
      const format = req.query.format as "csv" | "json" || "json";
      const analytics = await storage.getAnalytics();

      if (format === "csv") {
        const rows = [
          ["Metric", "Value"],
          ["Total Sent", analytics.totalSent.toString()],
          ["Successful", analytics.successful.toString()],
          ["Failed", analytics.failed.toString()],
          ["Pending", analytics.pending.toString()],
          ["Success Rate", `${analytics.successRate.toFixed(2)}%`],
          [""],
          ["Account Name", "Sent", "Daily Usage", "Daily Limit", "Status"],
          ...analytics.accountUsage.map((acc) => [
            acc.accountName,
            acc.sent.toString(),
            acc.dailyUsage.toString(),
            acc.dailyLimit.toString(),
            acc.status,
          ]),
        ];

        const csv = rows.map((row) => row.join(",")).join("\n");
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", "attachment; filename=analytics.csv");
        res.send(csv);
      } else {
        res.setHeader("Content-Type", "application/json");
        res.setHeader("Content-Disposition", "attachment; filename=analytics.json");
        res.json(analytics);
      }
    } catch (error) {
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to export analytics" });
    }
  });

  // Log Routes
  app.get("/api/logs", async (req, res) => {
    try {
      const logs = await storage.getLogs();
      res.json(logs);
    } catch (error) {
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to fetch logs" });
    }
  });

  app.get("/api/logs/recent", async (req, res) => {
    try {
      const logs = await storage.getRecentLogs(10);
      res.json(logs);
    } catch (error) {
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to fetch recent logs" });
    }
  });

  // Create HTTP server
  const httpServer = createServer(app);

  // Set up WebSocket server on a distinct path
  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  wss.on("connection", (ws: WebSocket) => {
    console.log("WebSocket client connected");
    emailService.registerWebSocketClient(ws);

    ws.on("error", (error) => {
      console.error("WebSocket error:", error);
    });

    ws.on("close", () => {
      console.log("WebSocket client disconnected");
    });
  });

  return httpServer;
}
