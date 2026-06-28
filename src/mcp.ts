import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import {
  listTaskLists,
  resolveTaskListId,
  listTasks,
  addTask,
  updateTask,
  deleteTask,
} from './google';

const server = new Server(
  { name: 'graft', version: '0.1.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'list_task_lists',
        description: 'List all Google Task lists',
        inputSchema: { type: 'object', properties: {} },
      },
      {
        name: 'list_tasks',
        description: 'List tasks in a specific task list',
        inputSchema: {
          type: 'object',
          properties: {
            list: { type: 'string', description: 'Task list name or ID (defaults to primary list)' },
            completed: { type: 'boolean', description: 'Whether to return completed tasks instead of active ones' },
          },
        },
      },
      {
        name: 'add_task',
        description: 'Add a new task to a list',
        inputSchema: {
          type: 'object',
          properties: {
            title: { type: 'string', description: 'The title of the task' },
            list: { type: 'string', description: 'Task list name or ID' },
            notes: { type: 'string', description: 'Additional notes/description' },
            due: { type: 'string', description: 'Due date in ISO YYYY-MM-DD format' },
          },
          required: ['title'],
        },
      },
      {
        name: 'complete_task',
        description: 'Mark a task as completed',
        inputSchema: {
          type: 'object',
          properties: {
            taskId: { type: 'string', description: 'The ID of the task to complete' },
            list: { type: 'string', description: 'Task list name or ID' },
          },
          required: ['taskId'],
        },
      },
      {
        name: 'delete_task',
        description: 'Delete a task',
        inputSchema: {
          type: 'object',
          properties: {
            taskId: { type: 'string', description: 'The ID of the task to delete' },
            list: { type: 'string', description: 'Task list name or ID' },
          },
          required: ['taskId'],
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  try {
    switch (name) {
      case 'list_task_lists': {
        const lists = await listTaskLists();
        return {
          content: [{ type: 'text', text: JSON.stringify(lists, null, 2) }],
        };
      }
      case 'list_tasks': {
        const listVal = args?.list as string | undefined;
        const compVal = args?.completed as boolean | undefined;
        const listId = await resolveTaskListId(listVal);
        const tasks = await listTasks(listId, !!compVal);
        return {
          content: [{ type: 'text', text: JSON.stringify(tasks, null, 2) }],
        };
      }
      case 'add_task': {
        const title = args?.title as string;
        const listVal = args?.list as string | undefined;
        const notes = args?.notes as string | undefined;
        const due = args?.due as string | undefined;
        const listId = await resolveTaskListId(listVal);
        const task = await addTask(listId, title, notes, due);
        return {
          content: [{ type: 'text', text: `Task created successfully: ${JSON.stringify(task)}` }],
        };
      }
      case 'complete_task': {
        const taskId = args?.taskId as string;
        const listVal = args?.list as string | undefined;
        const listId = await resolveTaskListId(listVal);
        const task = await updateTask(listId, taskId, { status: 'completed' });
        return {
          content: [{ type: 'text', text: `Task completed successfully: ${JSON.stringify(task)}` }],
        };
      }
      case 'delete_task': {
        const taskId = args?.taskId as string;
        const listVal = args?.list as string | undefined;
        const listId = await resolveTaskListId(listVal);
        await deleteTask(listId, taskId);
        return {
          content: [{ type: 'text', text: `Task ${taskId} deleted successfully.` }],
        };
      }
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error: any) {
    return {
      isError: true,
      content: [{ type: 'text', text: error.message }],
    };
  }
});

async function runServer() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

runServer().catch(console.error);
