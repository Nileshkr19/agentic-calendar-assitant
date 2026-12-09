# Frontend — Meet Agent

The frontend is the user-facing application for Meet Agent, an AI-powered calendar assistant.

Built with Next.js, React, TypeScript, and Tailwind CSS, it provides a conversational interface where users can interact with the AI agent, connect their Google Calendar, and manage their meetings.

## Overview

The frontend communicates with the backend through authenticated HTTP requests and Server-Sent Events (SSE).

Its primary responsibilities include:

- Providing the user interface for AI-powered calendar management.
- Handling user authentication through Descope.
- Managing Google Calendar connection flows.
- Sending natural-language messages to the backend.
- Displaying streamed AI responses.
- Showing agent tool-execution progress.
- Managing conversation threads and chat history.
- Handling loading states, errors, and retry interactions.

## Technology Stack

| Category       | Technology                    |
| -------------- | ----------------------------- |
| Framework      | Next.js 16                    |
| UI Library     | React 19                      |
| Language       | TypeScript                    |
| Styling        | Tailwind CSS 4                |
| Authentication | Descope Next SDK              |
| Communication  | Fetch API, Server-Sent Events |
| Backend        | Express API                   |

## Application Architecture

The frontend follows a component-based architecture.

```mermaid
flowchart TD
    USER[User]
    APP[Next.js Application]
    AUTH[Descope Authentication]
    DASH[Dashboard]
    CHAT[Chat Panel]
    CONNECTION[Connection Panel]
    API[API Client]
    BACKEND[Express Backend]

    USER --> APP
    APP --> AUTH
    APP --> DASH
    DASH --> CHAT
    DASH --> CONNECTION
    CHAT --> API
    CONNECTION --> API
    API --> BACKEND
    BACKEND -->|SSE Response Stream| API
    API --> CHAT
```

## Core Features

### 1. Authentication

Descope provides authentication for the application.

The frontend integrates the Descope Next SDK to manage the user authentication experience.

Authentication is required before accessing protected application functionality.

### 2. Dashboard

The dashboard provides the main workspace for interacting with Meet Agent.

It brings together the conversational interface and calendar connection functionality.

### 3. AI Chat Interface

The chat panel is the primary interface for communicating with the AI calendar assistant.

Users can submit natural-language requests such as:

- "Show my upcoming meetings."
- "Am I free tomorrow at 2 PM?"
- "Schedule a meeting for Friday."
- "Reschedule my meeting to next Monday."
- "Cancel my upcoming meeting."

The frontend sends messages to the backend agent API and displays the returned responses.

### 4. Server-Sent Events (SSE)

The frontend consumes streaming responses from the backend.

Instead of waiting for the complete AI response, the interface can update as the backend streams events.

The streaming experience supports:

- Incremental AI-generated text.
- Tool-execution progress updates.
- Completion handling.
- Error handling.

This makes longer AI operations more responsive and transparent to users.

### 5. Conversation Management

The application supports conversation thread management.

Users can:

- View existing conversation threads.
- Open a conversation.
- Continue an existing conversation.
- Delete a conversation.

The frontend communicates with the backend thread APIs to perform these operations.

### 6. Google Calendar Connection

The connection panel provides the interface for connecting Google Calendar.

The frontend uses the Descope SDK and communicates with the backend connection endpoints to initiate and refresh connection status.

This allows the AI assistant to operate on the user's authorized calendar.

### 7. Error and Loading States

The application handles different states during API and agent interactions.

Examples include:

- Waiting for an AI response.
- Receiving streamed content.
- Tool execution in progress.
- Failed requests.
- Retry interactions.
- Calendar connection errors.

## Project Structure

```text
frontend/
│
├── src/
│   │
│   ├── app/
│   │   └── ...
│   │
│   ├── components/
│   │   └── dashboard/
│   │       ├── chat-panel.tsx
│   │       ├── connection-panel.tsx
│   │       └── ...
│   │
│   └── lib/
│       ├── api.ts
│       ├── connection.ts
│       └── ...
│
├── public/
├── package.json
└── README.md
```

### Important Modules

| Module                  | Responsibility                             |
| ----------------------- | ------------------------------------------ |
| `app/`                  | Next.js application routes and layouts     |
| `components/dashboard/` | Dashboard UI components                    |
| `chat-panel.tsx`        | Chat interface and SSE response handling   |
| `connection-panel.tsx`  | Google Calendar connection UI              |
| `lib/api.ts`            | Backend API communication                  |
| `lib/connection.ts`     | Calendar connection-related frontend logic |

## API Communication

The frontend communicates with the backend through a centralized API layer.

The main backend endpoints used by the frontend include:

| Method | Endpoint                          | Purpose                                       |
| ------ | --------------------------------- | --------------------------------------------- |
| GET    | `/api/agent/threads`              | Retrieve conversation threads                 |
| GET    | `/api/agent/threads/:threadId`    | Load a conversation                           |
| DELETE | `/api/agent/threads/:threadId`    | Delete a conversation                         |
| POST   | `/api/agent/chat`                 | Send a message and receive streamed responses |
| GET    | `/api/connections`                | Retrieve connection information               |
| POST   | `/api/connections/connect`        | Initiate calendar connection                  |
| POST   | `/api/connections/refresh-status` | Refresh connection status                     |

The frontend uses authenticated requests when communicating with protected backend endpoints.

## Getting Started

### Prerequisites

- Node.js and npm.
- A running Meet Agent backend.
- A configured Descope project.

### 1. Clone the Repository

```bash
git clone https://github.com/Nileshkr19/agentic-calendar-assitant.git

cd agentic-calendar-assitant/frontend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create the frontend environment file:

```bash
cp .env.example .env.local
```

Configure the variables required by the frontend, including:

- Backend API base URL.
- Descope project configuration.
- Any other variables referenced by the frontend source code.

Use the existing `.env.example` and application configuration as the source of truth.

### 4. Start the Development Server

```bash
npm run dev
```

Open the application at:

```text
http://localhost:3000
```

Make sure the backend and PostgreSQL database are running before testing calendar functionality.

## Development Guidelines

- Keep components focused on individual UI responsibilities.
- Separate API communication from presentation components.
- Keep authentication handling consistent across protected requests.
- Handle SSE events and stream completion explicitly.
- Provide useful loading and error states.
- Avoid exposing secrets or private credentials in frontend code.
- Use TypeScript types for API requests and responses.
- Keep the UI responsive and accessible.

---

For the overall product vision and architecture, see the [root README](../README.md).

For backend implementation details, see the [Backend README](../backend/README.md).
