// Messages for the agent who works on a game: local/<game>/plans/messages.md. `npm start <game>` prints the open ones in
// full, before anything else about the game, so whoever works on it next reads them. Change them with `npm run message`.
//
//   - [ ] M1 (2026-12-25): `types.json` holds dead entries
//     What to do, and how to see that it is done.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseMessages as parse } from '@gaialabs/analysis';

/** Every message: { done, title, body }. The body is the indented text below the entry, without the indent */
export function parseMessages(text) {
    return parse(text).map(m => ({ done: m.done, title: m.title, body: m.body.join('\n').trim() }));
}

/** The open messages in plans/messages.md of a local folder, [] when there is none */
export function openMessages(local) {
    const path = join(local, 'plans/messages.md');
    return existsSync(path) ? parseMessages(readFileSync(path, 'utf-8')).filter(m => !m.done) : [];
}
