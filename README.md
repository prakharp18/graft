# graft

A simple CLI that creates, lists, updates, and deletes Google Tasks.

## Quick start

1. Create a Google Cloud project and enable **Google Tasks API**.
2. Create OAuth credentials (Desktop app) and download `credentials.json`.
3. Install dependencies:

```bash
npm install
```

4. Authenticate:

```bash
node src/cli.js auth --creds /path/to/credentials.json
```

5. Create a task:

```bash
node src/cli.js add "Buy milk" --list "Personal"
```

## Commands

Run `node src/cli.js --help` to see all commands and options.
