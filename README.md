# graft

A clean, secure CLI for managing Google Tasks.

## Quick Start

1. Create a Google Cloud Project and enable the **Google Tasks API**.
2. Create OAuth 2.0 Credentials (Desktop application).
3. Create a `.env` file in the project root matching `.env.example`:
   ```env
   GOOGLE_CLIENT_ID=your_client_id
   GOOGLE_CLIENT_SECRET=your_client_secret
   GOOGLE_REDIRECT_URI=http://localhost:3000/oauth2callback
   ```
4. Install dependencies:
   ```bash
   npm install
   ```
5. Log in (spawns local browser for authentication):
   ```bash
   npm run graft login
   ```

## CLI Usage

Run `npm run graft` with no arguments to see the help menu.

### Commands

* **List Task Lists:**
  ```bash
  npm run graft list-lists
  ```
* **List Tasks:** (Lists tasks inside a list; defaults to the primary list if `--list` is omitted)
  ```bash
  npm run graft list [--list <list-name-or-id>] [--completed]
  ```
* **Add a Task:**
  ```bash
  npm run graft add "<title>" [--list <list-name-or-id>] [--notes "<notes>"] [--due <YYYY-MM-DD>]
  ```
* **Complete a Task:**
  ```bash
  npm run graft complete <task-id> [--list <list-name-or-id>]
  ```
* **Delete a Task:**
  ```bash
  npm run graft delete <task-id> [--list <list-name-or-id>]
  ```

