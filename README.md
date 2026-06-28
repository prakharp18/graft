# Graft: CLI Task Automation | Node.js, TypeScript, Google Tasks API, OAuth 2.0, MCP, n8n

An advanced content and task automation tool that integrates the Google Tasks API with OAuth 2.0, hosts a Model Context Protocol (MCP) server, processes tasks using Natural Language Processing (NLP), and connects with n8n to automate upcoming and overdue task email reminders.

[![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Google Cloud](https://img.shields.io/badge/Google_Cloud-4285F4?style=for-the-badge&logo=google-cloud&logoColor=white)](https://cloud.google.com/)
[![MCP](https://img.shields.io/badge/MCP-Standard-orange?style=for-the-badge)](https://modelcontextprotocol.io/)
[![n8n](https://img.shields.io/badge/n8n-FF6C37?style=for-the-badge&logo=n8n&logoColor=white)](https://n8n.io/)

---

## Features

| Feature | Description |
|:---|:---|
| **CLI Task Management** | Direct commands to view lists, fetch active tasks, and complete or delete tasks from the terminal. |
| **Local NLP Parsing** | Automatically extracts dates and times (such as "buy eggs tomorrow at 8pm") from task descriptions without API key usage. |
| **MCP Server Integration** | Hosts a stdio-based MCP server so AI agents (like Claude Desktop or Cursor) can read, create, and manage tasks. |
| **n8n Automation Trigger** | Scans and posts upcoming (next 24 hours) and overdue tasks directly to an n8n webhook for automated notifications. |
| **Secure Token Storage** | Integrates OAuth 2.0 with a local token manager using restricted 0o600 file permissions to secure user keys. |

---

## System Architecture

```mermaid
flowchart TD
    User([User / Developer]) -->|CLI Commands| CLI[CLI Entrypoint: cli.ts]
    Agent([AI Agent / Cursor]) -->|Tool Requests| MCP[MCP Server: mcp.ts]
    Cron([Cron Scheduler]) -->|Alert Command| Alert[Alert Trigger: alerts.ts]
    
    CLI -->|CRUD Actions| GAPI[Google Tasks wrapper: google.ts]
    MCP -->|CRUD Actions| GAPI
    Alert -->|Fetch Tasks| GAPI
    
    GAPI -->|Extract Date/Time| NLP[NLP Parser: chrono-node]
    GAPI -->|Fetch / Write Tasks| GoogleCloud[Google Tasks API]
    GAPI -->|Load Credentials| Storage[Secure Storage: storage.ts]
    Storage -->|Load / Save tokens| JSON[(.graft-tokens.json)]
    
    Alert -->|Post Upcoming / Overdue Tasks| n8n[n8n Webhook Endpoint]
    n8n -->|Automated Notification| Email([Gmail / Slack Alert])
```

### Task Creation & NLP Sequence

```mermaid
sequenceDiagram
    actor User
    participant CLI as CLI/MCP
    participant Google as google.ts
    participant NLP as chrono-node
    participant API as Google API
    
    User->>CLI: graft add "Buy milk tomorrow at 8pm"
    CLI->>Google: addTask("Buy milk tomorrow at 8pm")
    Google->>NLP: parse("Buy milk tomorrow at 8pm")
    NLP-->>Google: return { text: "tomorrow at 8pm", date: "2026-06-29T20:00:00Z" }
    Note over Google: Title cleaned to: "Buy milk"<br>Due Date set to: 2026-06-29...
    Google->>API: insert(title: "Buy milk", due: "2026-06-29...")
    API-->>Google: return Created Task object
    Google-->>CLI: return Task details
    CLI-->>User: Console success output (with parsed due date)
```

---

## Getting Started

### Prerequisites
* Node.js (v18 or newer)
* Google Cloud Console account with the Google Tasks API enabled.
* OAuth 2.0 Client credentials set up as a Desktop Application.

### 1. Installation
Clone the repository and install dependencies:
```bash
git clone https://github.com/prakharp18/graft.git
cd graft
npm install
```

### 2. Configuration
Create a `.env` file in the root directory based on `.env.example`:
```env
GOOGLE_CLIENT_ID=your_client_id_here
GOOGLE_CLIENT_SECRET=your_client_secret_here
GOOGLE_REDIRECT_URI=http://localhost:3000/oauth2callback
N8N_WEBHOOK_URL=https://your-n8n-instance.com/webhook/google-tasks-alerts
```

### 3. Authentication
Run the login command to authenticate the CLI with Google Services:
```bash
npm run graft login
```
*This opens your default browser to authorize the application. Graft will capture the authorization token and store it securely.*

---

## How to Use

### Direct CLI Commands
* **List task lists:**
  ```bash
  npm run graft list-lists
  ```
* **List tasks:** (Shows active tasks, pass -c to see completed)
  ```bash
  npm run graft list [--list "List Name or ID"] [--completed]
  ```
* **Add a task (NLP-enabled):**
  ```bash
  npm run graft add "Review design layout next Monday at 2pm"
  ```
* **Complete a task:**
  ```bash
  npm run graft complete <task-id>
  ```
* **Delete a task:**
  ```bash
  npm run graft delete <task-id>
  ```

### Running the MCP Server
To expose these tools directly to AI clients like Cursor or Claude Desktop, start the stdio server:
```bash
npm run mcp
```

### Triggering n8n Alerts
To parse your lists and forward overdue/upcoming tasks to your n8n workflows:
```bash
npm run alerts
```

---

## Technical Implementation

### Core Components
* **googleapis**: Official SDK wrapper for real-time task synchronization.
* **chrono-node**: Pure local natural language date-time regex parser to minimize API latency and dependencies.
* **@modelcontextprotocol/sdk**: Exposes structural definitions (list_task_lists, list_tasks, add_task, complete_task, delete_task) via standard inputs and outputs.
* **native fetch**: Lightweight HTTP client used in alerts.ts to coordinate payload handoffs to n8n.

### Key Engineering Decisions
* **Dynamic Port Parsing**: Rather than hardcoding local server callback ports, Graft reads the port directly from the GOOGLE_REDIRECT_URI environment variable, preventing crashes if port 3000 is blocked.
* **Storage Isolation**: Tokens are stored locally inside .graft-tokens.json using POSIX owner-only permission formatting (0o600) to secure login keys on multi-user systems.
* **Fail-Fast Checks**: Validates environment configurations on boot, logging clear developer instructions instead of failing silently inside API calls.

---

## Task Model

| Property | Type | Description |
|:---|:---|:---|
| **id** | `string` | Unique identifier generated by Google |
| **title** | `string` | Task title (cleaned of any NLP date phrases) |
| **notes** | `string` | Optional description details |
| **status** | `string` | 'needsAction' (active) or 'completed' |
| **due** | `string` | ISO 8601 formatted date-time string |

---

## Contact

For questions or contributions, reach out at pporwal2019@gmail.com.
