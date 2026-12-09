# Meet Agent — AI-Powered Calendar Assistant

An AI-powered calendar assistant that helps users manage meetings through natural-language conversations.

Meet Agent uses an AI agent to understand scheduling requests and interact with Google Calendar, allowing users to check availability, create meetings, reschedule events, and manage their calendars without manually navigating calendar interfaces.

## Overview

Managing meetings often involves switching between calendar interfaces, checking availability, creating events, and coordinating schedules.

Meet Agent simplifies this process through a conversational AI interface. Users can describe what they want in natural language, and the AI agent determines the appropriate calendar operations and executes them through integrated tools.

The project combines AI agent orchestration, backend API development, third-party integrations, authentication, and real-time response streaming.

## Features

### AI-Powered Calendar Management

- Natural-language interaction with an AI calendar assistant.
- Retrieve upcoming Google Calendar events.
- Check calendar availability using Google Calendar FreeBusy.
- Create calendar events.
- Reschedule existing meetings.
- Cancel scheduled meetings.
- Request Google Meet conference links when creating events.

### Conversational Experience

- Persistent conversation threads.
- Contextual conversations using Mastra memory.
- Streaming AI responses using Server-Sent Events (SSE).
- Tool-execution progress updates.
- Conversation history management and deletion.

### Authentication and Integration

- User authentication using Descope.
- Google Calendar connection through Descope outbound applications.
- Authenticated backend APIs.
- Server-side calendar token management.


## Architecture

The current application follows a modular full-stack architecture.

```mermaid
flowchart TD
    USER[User]
    FE[Next.js Frontend]
    AUTH[Descope]
    API[Express Backend]
    AGENT[Mastra AI Agent]
    TOOLS[Calendar Tools]
    CAL[Calendar Service]
    GOOGLE[Google Calendar API]
    PG[(PostgreSQL)]
    MEM[(LibSQL / Mastra Memory)]

    USER --> FE
    FE --> AUTH
    FE -->|Authenticated API Requests| API
    API -->|Session Validation| AUTH
    API --> AGENT
    AGENT --> TOOLS
    TOOLS --> CAL
    CAL -->|Calendar Access Token| AUTH
    CAL --> GOOGLE
    API --> PG
    AGENT --> MEM
    API -->|SSE Response Stream| FE
```

### Technology Stack

| Layer                | Technologies                             |
| -------------------- | ---------------------------------------- |
| Frontend             | Next.js, React, TypeScript, Tailwind CSS |
| Backend              | Node.js, Express 5, TypeScript           |
| AI Agent             | Mastra                                   |
| Language Model       | Google Gemini                            |
| Authentication       | Descope                                  |
| Calendar Integration | Google Calendar API                      |
| Database             | PostgreSQL                               |
| Agent Memory         | Mastra Memory, LibSQL                    |
| Validation           | Zod                                      |
| Infrastructure       | Docker Compose                           |

## How It Works

1. The user signs in through the application using Descope.
2. The user connects their Google Calendar account.
3. The user submits a scheduling request through the chat interface.
4. The backend validates the user's authentication session.
5. The Mastra agent interprets the request and selects the appropriate calendar tool.
6. The calendar service communicates with Google Calendar using the user's authorized connection.
7. The agent streams its response and tool-execution updates to the frontend through SSE.

## Project Structure

```text
agentic-calendar-assitant/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── db/
│   │   ├── middleware/
│   │   ├── repositories/
│   │   ├── routes/
│   │   └── services/
│   ├── script/
│   ├── sql/
│   ├── package.json
│   └── README.md
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   └── lib/
│   ├── package.json
│   └── README.md
│
├── docker-compose.yml
└── README.md
```

## Getting Started

For detailed installation and configuration instructions, refer to the individual documentation:

- [**Backend Documentation**](backend/README.md) — Backend setup, API reference, agent architecture, calendar integration, database, and environment variables.
- [**Frontend Documentation**](frontend/README.md) — Frontend setup, application structure, authentication, API integration, and streaming chat interface.

### Prerequisites

- Node.js and npm
- Docker and Docker Compose
- Descope project with Google Calendar outbound application configured
- Google Gemini API key
- Google Calendar authorization configured in Descope

### Quick Start

Clone the repository:

```bash
git clone https://github.com/Nileshkr19/agentic-calendar-assitant.git

cd agentic-calendar-assitant
```

Start PostgreSQL:

```bash
docker compose up -d postgres
```

Then follow the backend and frontend README files to configure environment variables, install dependencies, apply database migrations, and start both applications.


## Project Goals

This project is being developed to explore and implement practical concepts in:

- AI agents and tool orchestration.
- Backend architecture and API design.
- Third-party API integrations.
- Authentication and authorization.
- Real-time data streaming.
- Database design and persistence.
- Distributed systems and service communication.

## Documentation

| Documentation                         | Description                                  |
| ------------------------------------- | -------------------------------------------- |
| [Root README](README.md)              | Product overview and architecture            |
| [Backend README](backend/README.md)   | Backend implementation and API documentation |
| [Frontend README](frontend/README.md) | Frontend architecture and setup              |

---

**Meet Agent** — Building a more conversational way to manage calendars and meetings.
