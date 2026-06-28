import fs from 'fs';
import path from 'path';

const TOKEN_PATH = path.join(process.cwd(), '.graft-tokens.json');

export function saveTokens(tokens: any): void {
  fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens, null, 2), { mode: 0o600 });
}

export function loadTokens(): any {
  if (!fs.existsSync(TOKEN_PATH)) return null;
  try {
    return JSON.parse(fs.readFileSync(TOKEN_PATH, 'utf8'));
  } catch {
    return null;
  }
}

