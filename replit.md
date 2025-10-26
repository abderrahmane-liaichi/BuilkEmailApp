# Bulk Email Sender - Multi-SMTP Campaign Manager

## Overview

A professional bulk email sender application designed for managing legitimate email campaigns across multiple Gmail SMTP accounts. The system provides real-time campaign monitoring, intelligent SMTP account rotation, recipient management, and comprehensive analytics. Built with a React frontend and Express backend, it emphasizes compliance with anti-spam regulations and Gmail's Terms of Service through explicit user warnings and responsible design patterns.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build System**
- React 18+ with TypeScript for type-safe component development
- Vite as the build tool and development server
- Wouter for lightweight client-side routing (dashboard, SMTP accounts, recipients, campaign, analytics, logs)
- React Query (TanStack Query) for server state management, caching, and real-time data synchronization

**UI Component System**
- shadcn/ui component library built on Radix UI primitives
- Material Design principles adapted for data-intensive dashboards
- Tailwind CSS for styling with custom design tokens
- Dark mode as the primary theme with light mode support
- Custom color palette focused on status visibility (success green, warning amber, error red)

**State Management**
- React Query for all server-side data (campaigns, SMTP accounts, recipients, analytics)
- WebSocket connection for real-time updates without polling
- Form state managed via React Hook Form with Zod validation
- Theme state persisted to localStorage

**Key UI Patterns**
- Card-based layouts for displaying SMTP accounts with usage metrics
- Real-time progress indicators for campaign execution
- File upload with drag-and-drop for recipient CSV imports
- Toast notifications for user feedback
- Modal dialogs for SMTP account configuration

### Backend Architecture

**Server Framework**
- Express.js with TypeScript for REST API endpoints
- WebSocket server for real-time campaign updates and status broadcasts
- Session-based architecture (infrastructure in place via connect-pg-simple)

**Email Service Layer**
- Nodemailer for SMTP transport management
- Multi-account rotation strategy to distribute sending load
- Per-account usage tracking (daily/hourly limits) to prevent hitting Gmail quotas
- Connection pooling with persistent transporters for active SMTP accounts
- Retry logic for failed sends with exponential backoff

**Campaign Management**
- Queue-based email processing system
- Template rendering with variable substitution ({{name}}, {{email}})
- Campaign state machine: idle → running → paused/completed
- Real-time progress tracking broadcast via WebSocket

**Storage Architecture**
- In-memory storage implementation (IStorage interface)
- Schema defined via Zod for runtime validation
- Database migration setup via Drizzle ORM (configured but storage layer uses in-memory maps)
- Structured for easy migration to PostgreSQL via Neon serverless driver

**Data Models**
- **SmtpAccount**: SMTP credentials, daily/hourly limits, status (active/disabled/error), usage tracking
- **Recipient**: Email addresses with optional custom fields for template personalization
- **Campaign**: Configuration (subject, sender name, template), execution state, progress metrics
- **EmailQueueItem**: Individual email jobs with status (pending/sent/failed/retry)
- **LogEntry**: Timestamped records of email sends with status and error details
- **Analytics**: Aggregated statistics (total sent, success rate, per-account usage, send rate history)

### Real-Time Communication

**WebSocket Integration**
- Bidirectional communication for live dashboard updates
- Message types: analytics-update, campaign-update, log-entry, smtp-status
- Automatic reconnection handling with exponential backoff
- React Query cache invalidation triggered by WebSocket messages

### External Dependencies

**Email Infrastructure**
- Gmail SMTP (smtp.gmail.com:587) with TLS
- Requires Gmail App Passwords (16-character tokens)
- Enforces 2FA requirement and daily sending limits (500 emails/day for personal, 2000/day for Google Workspace)

**Third-Party Libraries**
- **@neondatabase/serverless**: PostgreSQL driver for Neon (serverless Postgres)
- **nodemailer**: Core email sending functionality
- **papaparse**: CSV parsing for recipient list uploads
- **multer**: File upload middleware for handling CSV files
- **zod**: Schema validation for API requests and data models
- **recharts**: Data visualization for analytics charts

**Development Tools**
- Drizzle Kit for database schema management and migrations
- ESBuild for production builds
- TypeScript for type safety across client and server
- React Hook Form + Zod Resolver for type-safe form validation

### API Structure

**RESTful Endpoints**
- `GET /api/smtp` - List all SMTP accounts (passwords excluded)
- `POST /api/smtp` - Add new SMTP account with connection testing
- `POST /api/smtp/:id/test` - Test SMTP connection
- `DELETE /api/smtp/:id` - Remove SMTP account
- `POST /api/recipients/upload` - Upload recipient CSV file
- `GET /api/recipients` - List all recipients
- `DELETE /api/recipients` - Clear all recipients
- `POST /api/campaign` - Create new campaign
- `GET /api/campaign/active` - Get current campaign status
- `POST /api/campaign/start` - Begin campaign execution
- `POST /api/campaign/pause` - Pause running campaign
- `GET /api/analytics` - Fetch aggregated statistics
- `GET /api/analytics/export` - Export analytics as CSV/JSON
- `GET /api/logs` - Retrieve email send logs
- `GET /api/logs/recent` - Get recent log entries

**WebSocket Protocol**
- Single `/ws` endpoint for all real-time events
- JSON message format with type discriminators
- Client-initiated connection, server-pushed updates

### Security & Compliance

**Data Protection**
- SMTP passwords never returned to frontend after initial storage
- App passwords stored in memory (designed for migration to encrypted database storage)
- Session management infrastructure via connect-pg-simple

**Legal Compliance Framework**
- Prominent warnings about CAN-SPAM, GDPR, and CASL requirements
- Explicit user responsibility acknowledgment for recipient consent
- Design emphasizes legitimate use cases only
- No built-in mechanisms for purchased/scraped lists