import { listTaskLists, listTasks } from './google';
import dotenv from 'dotenv';

dotenv.config();

export async function runAlerts(): Promise<void> {
  const webhookUrl = process.env.N8N_WEBHOOK_URL;
  if (!webhookUrl) {
    console.error('Error: N8N_WEBHOOK_URL is not set in .env file.');
    process.exit(1);
  }

  try {
    const lists = await listTaskLists();
    const now = new Date();
    const oneDayFromNow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const overdue: any[] = [];
    const upcoming: any[] = [];

    for (const list of lists) {
      const tasks = await listTasks(list.id);
      for (const task of tasks) {
        if (task.status === 'completed' || !task.due) continue;
        const due = new Date(task.due);
        if (due < now) {
          overdue.push({ listTitle: list.title, ...task });
        } else if (due <= oneDayFromNow) {
          upcoming.push({ listTitle: list.title, ...task });
        }
      }
    }

    if (overdue.length === 0 && upcoming.length === 0) {
      console.log('No upcoming or overdue tasks found.');
      return;
    }

    const payload = { overdue, upcoming, timestamp: now.toISOString() };
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      console.log(`Alerts sent to n8n successfully (${overdue.length} overdue, ${upcoming.length} upcoming).`);
    } else {
      console.error(`Failed to send alerts to n8n: ${response.status} ${response.statusText}`);
    }
  } catch (error: any) {
    console.error('Error checking alerts:', error.message);
  }
}

