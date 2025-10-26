# Bulk Email Sender - Multi-SMTP Campaign Manager

A professional bulk email sender application with multi-Gmail SMTP account rotation, real-time analytics, and intelligent campaign management.

## ⚠️ LEGAL NOTICE & IMPORTANT WARNINGS

**READ THIS CAREFULLY BEFORE USING THIS APPLICATION**

### Anti-Spam Laws & Regulations

This application is a tool for **legitimate bulk email sending only**. You MUST comply with all applicable laws and regulations, including but not limited to:

- **CAN-SPAM Act (United States)**: Requires opt-in consent, accurate sender information, and unsubscribe mechanisms
- **GDPR (European Union)**: Requires explicit consent for email marketing and data processing
- **CASL (Canada)**: Requires express or implied consent before sending commercial emails
- **Other international anti-spam laws** in your jurisdiction

**ILLEGAL USES ARE STRICTLY PROHIBITED:**
- ❌ Sending unsolicited commercial emails (spam)
- ❌ Sending to purchased or scraped email lists without explicit consent
- ❌ Misrepresenting sender identity or using deceptive subject lines
- ❌ Failing to provide unsubscribe mechanisms
- ❌ Violating Gmail's Terms of Service

### Gmail Terms of Service

**Gmail Account Requirements:**
- ✅ You MUST enable 2-Factor Authentication on all Gmail accounts
- ✅ Use App Passwords (NOT your regular Gmail password)
- ✅ Respect Gmail's sending limits (typically 500 emails/day for personal accounts, 2000/day for Google Workspace)
- ✅ Only send to recipients who have explicitly opted in to receive emails
- ✅ Include proper unsubscribe links and sender identification
- ⚠️ Violation of Gmail's Terms of Service can result in account suspension or termination

### Your Responsibilities

By using this application, you agree that:

1. **You are solely responsible** for ensuring all recipients have provided explicit consent to receive emails
2. **You will comply** with all applicable anti-spam laws and regulations
3. **You will not use** this application for illegal, unethical, or harmful purposes
4. **You understand** that the developers of this application are not responsible for your use or misuse of the software
5. **You will include** proper unsubscribe mechanisms in all email campaigns
6. **You will maintain** accurate records of consent for all recipients

### Penalties for Violations

Violating anti-spam laws can result in:
- ✋ Civil penalties up to $43,280 per violation (CAN-SPAM Act)
- ✋ Criminal penalties including imprisonment
- ✋ Email account suspension or termination
- ✋ Legal action from recipients
- ✋ Damage to sender reputation and deliverability

---

## Features

### 🚀 Core Features
- **Multi-SMTP Account Management**: Add, test, and manage multiple Gmail SMTP accounts
- **Automatic Account Rotation**: Intelligent rotation based on hourly/daily limits and account health
- **Bulk Email Sending**: Process thousands of emails with personalization support
- **CSV/TXT Upload**: Easy recipient list management with drag-and-drop upload
- **Email Personalization**: Support for placeholders like `{{name}}`, `{{email}}`, and custom fields
- **Real-time Analytics**: Live dashboard with send rates, success rates, and account usage
- **Campaign Management**: Start, stop, and monitor campaigns with detailed progress tracking
- **Activity Logs**: Complete history of all email sending activity with error details
- **Queue Management**: In-memory queue with retry logic and exponential backoff
- **WebSocket Updates**: Real-time dashboard updates without page refresh

### 🎨 User Interface
- Modern, responsive dashboard design
- Dark/Light mode support
- Sidebar navigation
- Real-time metrics and charts
- Beautiful loading and error states

---

## Quick Start

### Prerequisites

- Node.js 20 or higher
- Gmail account(s) with 2FA enabled and App Passwords generated

### Installation

1. **Clone or download this repository**

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up Gmail App Passwords**
   
   For each Gmail account you want to use:
   - Enable 2-Factor Authentication: [Google Account Security](https://myaccount.google.com/security)
   - Generate an App Password: [App Passwords](https://myaccount.google.com/apppasswords)
   - Save the 16-character App Password (you'll enter it in the UI)

4. **Start the application**
   ```bash
   npm run dev
   ```

5. **Open in browser**
   ```
   http://localhost:5000
   ```

---

## Usage Guide

### 1. Add SMTP Accounts

1. Navigate to **SMTP Accounts** in the sidebar
2. Click **Add Account**
3. Fill in the form:
   - **Account Name**: A friendly name (e.g., "Gmail Account 1")
   - **Email Address**: Your Gmail address
   - **App Password**: The 16-character App Password from Google
   - **Daily Limit**: Max emails per day (default: 500)
   - **Hourly Limit**: Max emails per hour (default: 100)
4. Click **Add Account**
5. Test the connection using the **Test** button on the account card

### 2. Upload Recipients

1. Navigate to **Recipients**
2. Upload a CSV or TXT file with email addresses
   - **CSV Format**: Must have an `email` column (case-insensitive)
   - **TXT Format**: One email per line
   - **Personalization**: CSV files can include additional columns like `name` for personalization

Example CSV:
```csv
email,name
john@example.com,John Doe
jane@example.com,Jane Smith
```

Example TXT:
```
john@example.com
jane@example.com
```

### 3. Create and Start Campaign

1. Navigate to **Campaign**
2. Configure your email:
   - **Sender Name**: The name recipients will see
   - **Subject Line**: Email subject
   - **HTML Template**: Your email content
     - Use `{{name}}` for recipient name
     - Use `{{email}}` for recipient email
     - Add custom placeholders matching CSV column names
3. Preview your email on the right side
4. Click **Start Campaign**

### 4. Monitor Progress

- **Dashboard**: View real-time metrics and recent activity
- **Analytics**: Detailed charts and account usage breakdown
- **Logs**: Complete activity history with error details
- **Campaign Page**: Live progress bar and send statistics

### 5. Export Analytics

1. Navigate to **Analytics**
2. Click **Export CSV** or **Export JSON**
3. Download the complete analytics report

---

## Configuration

### SMTP Account Limits

Default limits (configurable per account):
- **Daily Limit**: 500 emails (Gmail personal account limit)
- **Hourly Limit**: 100 emails (recommended for better deliverability)

Google Workspace accounts typically have higher limits (2000/day).

### Campaign Settings

Default campaign configuration:
- **Delay Between Emails**: 1000ms (1 second)
- **Emails Per Batch**: 50
- **Batch Delay**: 15000ms (15 seconds)
- **Max Retries**: 3
- **Retry Delay**: 5000ms (5 seconds)

These settings are automatically applied but can be adjusted in the code (`server/email-service.ts`).

---

## Personalization

The email template supports placeholders that will be replaced with recipient-specific data:

### Built-in Placeholders
- `{{email}}` - Recipient's email address
- `{{name}}` - Recipient's name (from CSV or defaults to email)

### Custom Placeholders
Any column in your CSV file can be used as a placeholder:

CSV:
```csv
email,name,company,position
john@example.com,John Doe,Acme Corp,Manager
```

Template:
```html
<p>Hi {{name}},</p>
<p>We noticed you work at {{company}} as a {{position}}.</p>
```

---

## Technical Details

### Architecture

- **Frontend**: React + TypeScript + Vite
- **Backend**: Express.js + Node.js
- **Real-time**: WebSocket for live updates
- **Storage**: In-memory (data persists during runtime only)
- **Email**: Nodemailer with Gmail SMTP
- **CSV Parsing**: PapaParse

### File Structure

```
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Page components
│   │   ├── hooks/         # Custom React hooks
│   │   └── lib/           # Utilities and query client
├── server/                 # Backend Express server
│   ├── routes.ts          # API endpoints
│   ├── storage.ts         # In-memory data storage
│   └── email-service.ts   # Email sending logic
├── shared/                 # Shared types and schemas
│   └── schema.ts          # Zod schemas and TypeScript types
└── README.md              # This file
```

### API Endpoints

#### SMTP Accounts
- `GET /api/smtp` - List all SMTP accounts
- `POST /api/smtp` - Add new SMTP account
- `POST /api/smtp/:id/test` - Test SMTP connection
- `DELETE /api/smtp/:id` - Remove SMTP account

#### Recipients
- `GET /api/recipients` - List all recipients
- `POST /api/recipients/upload` - Upload recipient list (CSV/TXT)
- `DELETE /api/recipients` - Clear all recipients

#### Campaign
- `GET /api/campaign/active` - Get active campaign status
- `POST /api/campaign/start` - Start new campaign
- `POST /api/campaign/stop` - Stop active campaign

#### Analytics & Logs
- `GET /api/analytics` - Get analytics data
- `GET /api/analytics/export?format=csv|json` - Export analytics
- `GET /api/logs` - Get all logs
- `GET /api/logs/recent` - Get recent logs

#### WebSocket
- `WS /ws` - Real-time updates for analytics and campaign progress

---

## Troubleshooting

### SMTP Connection Failed

**Problem**: "Connection test failed" or "Authentication error"

**Solutions**:
1. ✅ Verify 2FA is enabled on your Gmail account
2. ✅ Generate a new App Password (not your regular password)
3. ✅ Remove all spaces from the App Password
4. ✅ Check that the email address is correct
5. ✅ Ensure the account is not locked or suspended

### Emails Not Sending

**Problem**: Campaign stuck or emails failing

**Solutions**:
1. ✅ Check SMTP account status on the SMTP Accounts page
2. ✅ Review error logs on the Logs page
3. ✅ Verify accounts haven't reached daily/hourly limits
4. ✅ Check for network connectivity issues
5. ✅ Review email content for spam trigger words

### Recipients Not Uploading

**Problem**: CSV/TXT upload fails or shows 0 recipients

**Solutions**:
1. ✅ Ensure file has valid email addresses
2. ✅ For CSV: Include an `email` column header
3. ✅ For TXT: One email per line
4. ✅ Check for proper email format (no spaces, valid domain)
5. ✅ File size should be reasonable (<10MB)

---

## Best Practices

### Email Deliverability

1. **Warm Up Accounts**: Start with small volumes and gradually increase
2. **Monitor Bounce Rates**: Remove invalid emails from your list
3. **Include Unsubscribe Links**: Always provide an easy way to opt-out
4. **Use Proper From Names**: Be clear about who the email is from
5. **Avoid Spam Triggers**: Don't use excessive caps, exclamation marks, or spam words
6. **Send Relevant Content**: Only send to engaged, opted-in subscribers

### Account Management

1. **Use Multiple Accounts**: Distribute sending across multiple accounts
2. **Respect Limits**: Don't exceed daily/hourly limits
3. **Monitor Account Health**: Check for errors and account status regularly
4. **Rotate Accounts**: The system automatically rotates to prevent overuse
5. **Keep Credentials Secure**: Never commit credentials to version control

### Data Management

1. **Clean Your Lists**: Remove bounces and unsubscribes regularly
2. **Segment Recipients**: Send targeted emails to relevant segments
3. **Test Before Sending**: Always test with a small group first
4. **Backup Important Data**: Export analytics and logs regularly
5. **Respect Privacy**: Handle recipient data responsibly and securely

---

## Development

### Running Locally

```bash
# Install dependencies
npm install

# Start development server (with hot reload)
npm run dev

# Build for production
npm run build

# Run tests (if configured)
npm test
```

### Environment Variables

This application runs locally by default. For production deployment:

- `PORT`: Server port (default: 5000)
- `NODE_ENV`: Environment (development/production)

### Data Persistence

**Important**: This application uses in-memory storage. All data (SMTP accounts, recipients, campaigns, logs) will be lost when the server restarts.

For production use with persistent storage:
1. Migrate to a proper database (PostgreSQL, MySQL, etc.)
2. Update `server/storage.ts` to use database queries
3. Implement proper backup and recovery procedures

---

## Security Considerations

1. **Never commit credentials**: App Passwords should never be in version control
2. **Use HTTPS**: In production, always use HTTPS to encrypt traffic
3. **Secure WebSocket**: Use WSS (WebSocket Secure) in production
4. **Input Validation**: All inputs are validated using Zod schemas
5. **Rate Limiting**: Consider adding rate limiting in production
6. **Access Control**: Add authentication/authorization for multi-user setups

---

## License

This project is provided as-is for educational and legitimate business purposes only. The developers are not responsible for misuse of this software.

---

## Support

For issues, questions, or feature requests:
1. Review this README thoroughly
2. Check the Troubleshooting section
3. Review error logs in the application
4. Ensure compliance with all legal requirements

---

## Disclaimer

This software is provided "AS IS", without warranty of any kind, express or implied. The authors and copyright holders shall not be liable for any claim, damages, or other liability arising from the use of this software.

**YOU ARE SOLELY RESPONSIBLE FOR ENSURING YOUR USE COMPLIES WITH ALL APPLICABLE LAWS AND REGULATIONS.**
