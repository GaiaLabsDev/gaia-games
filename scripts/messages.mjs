// Messages for the agent who works on a game: local/<game>/plans/messages.md. `npm start <game>` prints the open ones in
// full, before anything else about the game, so whoever works on it next reads them.
//
//   - [ ] M1 (2026-12-25): `types.json` holds dead entries
//     What to do, and how to see that it is done.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ENTRY = /^- \[( |x)\] (.*)$/;

/** Every message: { done, title, body }. The body is the indented text below the entry, without the indent */
export function parseMessages(text) {
    const messages = [];
    let current = null;
    for (const line of text.split(/\r?\n/)) {
        const m = ENTRY.exec(line);
        if (m) messages.push(current = { done: m[1] === 'x', title: m[2], body: [] });
        else if (current && (line.startsWith('  ') || line.trim() === '')) current.body.push(line.slice(2));
        else current = null;   // a heading or text at the margin ends the entry
    }
    return messages.map(m => ({ ...m, body: m.body.join('\n').trim() }));
}

/** The open messages in plans/messages.md of a local folder, [] when there is none */
export function openMessages(local) {
    const path = join(local, 'plans/messages.md');
    return existsSync(path) ? parseMessages(readFileSync(path, 'utf-8')).filter(m => !m.done) : [];
}
