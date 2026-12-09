# Backend — Meet Agent

The backend powers Meet Agent, an AI-powered calendar assistant that allows users to manage their Google Calendar through natural-language conversations.

Built with Node.js, Express, TypeScript, and Mastra, the backend handles authentication, AI agent orchestration, calendar operations, conversation management, and communication with external services.

## Overview

The backend acts as the central application layer between the frontend, AI agent, database, authentication provider, and Google Calendar API.

Its primary responsibilities include:

- Processing conversational requests from users.
- Authenticating and validating user sessions.
- Orchestrating AI responses using Mastra and Google Gemini.
- Executing calendar operations through agent tools.
- Managing Google Calendar connections and access tokens.
- Persisting user and conversation-related data.
- Streaming AI responses and tool-execution updates to the frontend.

## Architecture

The backend follows a modular architecture that separates HTTP routing, authentication, business logic, database access, and AI agent orchestration.

```mermaid
flowchart TD
    FE[Next.js Frontend]
    API[Express API]
    AUTH[Descope Authentication]
    AGENT[Mastra Agent]
    TOOLS[Agent Tools]
    CAL[Calendar Service]
    CONN[Connection Service]
    TOKEN[Token Service]
    GOOGLE[Google Calendar API]
    PG[(PostgreSQL)]
    MEM[(LibSQL Memory)]

    FE -->|HTTP / SSE| API
    API --> AUTH
    API --> AGENT
    API --> PG
    AGENT --> TOOLS
    AGENT --> MEM
    TOOLS --> CAL
    CAL --> TOKEN
    CAL --> GOOGLE
    CONN --> AUTH
    CONN --> PG
```

## Technology Stack

| Category             | Technology               |
| -------------------- | ------------------------ |
| Runtime              | Node.js                  |
| Language             | TypeScript               |
| Framework            | Express 5                |
| AI Framework         | Mastra                   |
| LLM                  | Google Gemini            |
| Authentication       | Descope                  |
| Calendar Integration | Google Calendar API      |
| Relational Database  | PostgreSQL               |
| Agent Memory         | LibSQL, Mastra Memory    |
| Validation           | Zod                      |
| Streaming            | Server-Sent Events (SSE) |
| Database Driver      | pg                       |

## Core Modules

### 1. Authentication and Session Management

Descope handles user authentication and session management.

The backend validates incoming sessions through authentication middleware before allowing access to protected routes.

Responsibilities include:

- Validating Descope sessions.
- Extracting authenticated user information.
- Resolving application user records.
- Attaching authenticated user context to requests.
- Protecting private API endpoints.

User identity is derived from the validated session rather than trusting user identifiers supplied in request bodies.

### 2. AI Agent Orchestration

The AI layer is implemented using Mastra and Google Gemini.

The agent interprets natural-language requests and determines which tools are required to complete a calendar operation.

Examples:

- "Show my upcoming meetings."
- "Check whether I am free tomorrow afternoon."
- "Schedule a meeting with the team."
- "Move my meeting to Friday."
- "Cancel my 3 PM meeting."

The agent uses registered tools to interact with application services instead of directly accessing external APIs.

### 3. Agent Tools

Agent tools connect the AI agent with backend business logic.

They expose calendar capabilities to the agent and delegate actual operations to the calendar service.

This separation keeps AI orchestration independent from Google Calendar implementation details.

### 4. Calendar Service

The calendar service handles communication with Google Calendar.

Implemented operations include:

- Retrieving upcoming events.
- Checking availability through the FreeBusy API.
- Creating calendar events.
- Rescheduling existing events.
- Cancelling events.
- Requesting Google Meet conference data during event creation.

The service uses the user's authorized Google Calendar connection.

### 5. Connection and Token Management

The connection service manages Google Calendar connection information through Descope outbound applications.

The token service handles the calendar access credentials required for Google Calendar API requests.

This keeps external authorization and token handling separate from the AI agent's responsibilities.

### 6. Conversation and Memory Management

Mastra Memory and LibSQL support conversation context.

The application also manages conversation threads and their associated data.

Implemented capabilities include:

- Creating and retrieving conversation threads.
- Loading conversation history.
- Maintaining conversational context.
- Deleting conversation threads.
- Streaming agent responses.

## API Reference

Base URL:

```text
http://localhost:5000
```

The following endpoints represent the current backend API surface.

### Health

| Method | Endpoint  | Description          |
| ------ | --------- | -------------------- |
| GET    | `/health` | Check backend health |

### Calendar Connections

| Method | Endpoint                          | Description                               |
| ------ | --------------------------------- | ----------------------------------------- |
| GET    | `/api/connections`                | Retrieve connection information           |
| POST   | `/api/connections/connect`        | Initiate or process a calendar connection |
| POST   | `/api/connections/refresh-status` | Refresh connection status                 |

### Agent and Conversations

| Method | Endpoint                       | Description                     |
| ------ | ------------------------------ | ------------------------------- |
| GET    | `/api/agent/threads`           | Retrieve conversation threads   |
| GET    | `/api/agent/threads/:threadId` | Retrieve a specific thread      |
| DELETE | `/api/agent/threads/:threadId` | Delete a conversation thread    |
| POST   | `/api/agent/chat`              | Submit a conversational request |

### Chat Streaming

The chat endpoint uses Server-Sent Events (SSE) to stream responses.

The streaming workflow supports:

- AI-generated text deltas.
- Tool-execution progress.
- Completion events.
- Error handling.

This allows the frontend to display responses incrementally instead of waiting for the entire agent execution to finish.

## Database Design

The backend uses PostgreSQL for application data and LibSQL for Mastra memory.

### PostgreSQL

PostgreSQL stores application-level relational data, including user and connection-related records.

Database access is organized through repositories to separate persistence logic from business services.

### LibSQL

LibSQL is used by Mastra Memory for conversational context.

It is currently configured as a local database file.

## Project Structure

```text
backend/
│
├── src/
│   ├── config/
│   │   ├── agent-instructions.ts
│   │   ├── memory.ts
│   │   └── ...
│   │
│   ├── db/
│   │   └── pool.ts
│   │
│   ├── middleware/
│   │   └── requireSession.ts
│   │
│   ├── repositories/
│   │   ├── user.repository.ts
│   │   └── connection.repository.ts
│   │
│   ├── routes/
│   │   ├── agent.routes.ts
│   │   └── connection.routes.ts
│   │
│   ├── services/
│   │   ├── agent.service.ts
│   │   ├── agent-tools.service.ts
│   │   ├── calendar.service.ts
│   │   ├── connection.service.ts
│   │   └── token.service.ts
│   │
│   └── index.ts
│
├── script/
│   └── migrate.ts
│
├── sql/
├── package.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js and npm.
- Docker and Docker Compose.
- A running PostgreSQL instance.
- A Descope project configured for authentication and Google Calendar outbound applications.
- A Google Gemini API key.

### 1. Start PostgreSQL

From the repository root:

```bash
docker compose up -d postgres
```

### 2. Configure Environment Variables

Create the backend environment file using the variables required by the backend configuration.

```bash
cp .env.example .env
```

Configure the required values, including:

- Database connection details.
- Descope configuration.
- Google Gemini API key.
- Application port and frontend origin.
- Any other variables referenced by the backend configuration.

Use your actual `.env.example` as the source of truth for variable names.

### 3. Install Dependencies

```bash
cd backend
npm install
```

### 4. Run Database Migrations

Use the migration command defined in `backend/package.json` to initialize the database schema.

### 5. Start the Backend

Use the development script defined in `backend/package.json`.

The backend should be available at:

```text
http://localhost:5000
```

Check the health endpoint:

```bash
curl http://localhost:5000/health
```

## Development Considerations

- Keep route handlers focused on HTTP request and response handling.
- Put business logic inside service modules.
- Keep database operations inside repositories.
- Derive user identity from validated authentication sessions.
- Keep Google Calendar operations independent of agent orchestration.
- Validate incoming requests before processing them.
- Handle external API failures and streaming errors gracefully.
- Never commit API keys, credentials, or access tokens.

---

For the overall product vision and architecture, see the [root README](../README.md).
