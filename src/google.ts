import { google } from 'googleapis';
import http from 'http';
import { URL } from 'url';
import open from 'open';
import dotenv from 'dotenv';
import * as chrono from 'chrono-node';
import { loadTokens } from './storage';

dotenv.config();

const SCOPES = ['https://www.googleapis.com/auth/tasks'];


export function getOAuthClient() {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI } = process.env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI) {
    throw new Error('Missing Google OAuth environment variables in .env file.');
  }
  return new google.auth.OAuth2(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI);
}

export async function authenticate(): Promise<any> {
  const oauth2Client = getOAuthClient();
  const redirectUri = process.env.GOOGLE_REDIRECT_URI!;
  const parsedRedirect = new URL(redirectUri);
  const port = parsedRedirect.port ? parseInt(parsedRedirect.port, 10) : 80;

  const authorizeUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent'
  });

  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        if (req.url && req.url.startsWith(parsedRedirect.pathname)) {
          const qs = new URL(req.url, redirectUri).searchParams;
          const code = qs.get('code');

          res.writeHead(200, { 'Content-Type': 'text/plain' });
          res.end('Authentication successful! You can close this tab and return to the terminal.');
          server.close();

          if (code) {
            const { tokens } = await oauth2Client.getToken(code);
            resolve(tokens);
          } else {
            reject(new Error('No authorization code received.'));
          }
        }
      } catch (err) {
        server.close();
        reject(err);
      }
    });

    server.on('error', (err) => {
      reject(new Error(`Failed to start local callback server: ${err.message}`));
    });

    server.listen(port, () => {
      open(authorizeUrl).catch((err) => {
        server.close();
        reject(new Error(`Failed to open browser: ${err.message}`));
      });
    });
  });
}

function getTasksClient() {
  const oauth2Client = getOAuthClient();
  const tokens = loadTokens();
  if (!tokens) throw new Error('No tokens found. Please run "graft login" first.');
  oauth2Client.setCredentials(tokens);
  return google.tasks({ version: 'v1', auth: oauth2Client });
}

export async function listTaskLists(): Promise<any[]> {
  const tasks = getTasksClient();
  const res = await tasks.tasklists.list();
  return res.data.items || [];
}

export async function resolveTaskListId(listNameOrId?: string): Promise<string> {
  if (!listNameOrId) return '@default';
  const tasks = getTasksClient();
  const res = await tasks.tasklists.list();
  const lists = res.data.items || [];
  const found = lists.find(
    (l) => l.id === listNameOrId || l.title?.toLowerCase() === listNameOrId.toLowerCase()
  );
  return found?.id || listNameOrId;
}

export async function listTasks(listId: string, showCompleted = false): Promise<any[]> {
  const tasks = getTasksClient();
  const res = await tasks.tasks.list({
    tasklist: listId,
    showCompleted,
    showHidden: showCompleted,
  });
  return res.data.items || [];
}

export async function addTask(listId: string, title: string, notes?: string, due?: string): Promise<any> {
  let finalTitle = title;
  let finalDue = due;

  if (!finalDue) {
    const parsed = chrono.parse(title);
    if (parsed.length > 0) {
      const match = parsed[0];
      finalDue = match.start.date().toISOString();
      finalTitle = title.replace(match.text, '').replace(/\s+/g, ' ').trim();
    }
  }

  const tasks = getTasksClient();
  const res = await tasks.tasks.insert({
    tasklist: listId,
    requestBody: { title: finalTitle, notes, due: finalDue },
  });
  return res.data;
}


export async function updateTask(listId: string, taskId: string, requestBody: any): Promise<any> {
  const tasks = getTasksClient();
  const res = await tasks.tasks.patch({
    tasklist: listId,
    task: taskId,
    requestBody,
  });
  return res.data;
}

export async function deleteTask(listId: string, taskId: string): Promise<void> {
  const tasks = getTasksClient();
  await tasks.tasks.delete({
    tasklist: listId,
    task: taskId,
  });
}



