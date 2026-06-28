import { Command } from 'commander';
import {
  authenticate,
  listTaskLists,
  resolveTaskListId,
  listTasks,
  addTask,
  updateTask,
  deleteTask,
} from './google';
import { saveTokens } from './storage';
import { runAlerts } from './alerts';
import pkg from '../package.json';

const program = new Command();

program
  .name('graft')
  .description('CLI Task Automation for Google Tasks')
  .version(pkg.version);

program
  .command('login')
  .description('Authenticate with Google Services')
  .action(async () => {
    try {
      const tokens = await authenticate();
      saveTokens(tokens);
      console.log('Success! Logged in.');
    } catch (error) {
      console.error('Login failed:', error);
    }
  });

program
  .command('list-lists')
  .description('List all Google Task lists')
  .action(async () => {
    try {
      const lists = await listTaskLists();
      if (lists.length === 0) {
        console.log('No task lists found.');
      } else {
        lists.forEach((list: any) => {
          console.log(`- ${list.title} (ID: ${list.id})`);
        });
      }
    } catch (error) {
      console.error('Error fetching lists:', error);
    }
  });

program
  .command('list')
  .description('List tasks in a task list')
  .option('-l, --list <list>', 'Task list name or ID')
  .option('-c, --completed', 'Show completed tasks')
  .action(async (options) => {
    try {
      const listId = await resolveTaskListId(options.list);
      const tasks = await listTasks(listId, !!options.completed);
      if (tasks.length === 0) {
        console.log('No tasks found.');
      } else {
        tasks.forEach((t: any) => {
          const marker = t.status === 'completed' ? '[x]' : '[ ]';
          console.log(`${marker} ${t.title} (ID: ${t.id})`);
        });
      }
    } catch (error: any) {
      console.error('Error listing tasks:', error.message);
    }
  });

program
  .command('add <title>')
  .description('Add a new task')
  .option('-l, --list <list>', 'Task list name or ID')
  .option('-n, --notes <notes>', 'Task notes')
  .option('-d, --due <due>', 'Due date (ISO format YYYY-MM-DD)')
  .action(async (title, options) => {
    try {
      const listId = await resolveTaskListId(options.list);
      const task = await addTask(listId, title, options.notes, options.due);
      const dueInfo = task.due ? ` (Due: ${task.due})` : '';
      console.log(`Added task: "${task.title}"${dueInfo} (ID: ${task.id})`);
    } catch (error: any) {
      console.error('Error adding task:', error.message);
    }
  });

program
  .command('complete <taskId>')
  .description('Mark a task as completed')
  .option('-l, --list <list>', 'Task list name or ID')
  .action(async (taskId, options) => {
    try {
      const listId = await resolveTaskListId(options.list);
      await updateTask(listId, taskId, { status: 'completed' });
      console.log('Task marked as completed.');
    } catch (error: any) {
      console.error('Error completing task:', error.message);
    }
  });

program
  .command('delete <taskId>')
  .description('Delete a task')
  .option('-l, --list <list>', 'Task list name or ID')
  .action(async (taskId, options) => {
    try {
      const listId = await resolveTaskListId(options.list);
      await deleteTask(listId, taskId);
      console.log('Task deleted.');
    } catch (error: any) {
      console.error('Error deleting task:', error.message);
    }
  });

program
  .command('alerts')
  .description('Check for upcoming/overdue tasks and trigger n8n workflows')
  .action(async () => {
    try {
      await runAlerts();
    } catch (error: any) {
      console.error('Error running alerts:', error.message);
    }
  });

program.parse();

if (process.argv.length <= 2) {
  program.help();
}



