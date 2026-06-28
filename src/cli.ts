import { Command } from 'commander';
import { authenticate, listTaskLists } from './google';
import { saveTokens } from './storage';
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

program.parse();


