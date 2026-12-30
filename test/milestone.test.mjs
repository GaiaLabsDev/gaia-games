// Milestones in gaia-games: the evidence command, what commit prints, the plan template and its move, the new-game check
// of npm start, and the milestone block per region. The ROMs here are made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as analysis from '@gaialabs/analysis';
import { milestoneNews } from '../scripts/commit.mjs';
import { readHistory, readReport, writeReport } from '../scripts/metrics.mjs';
import { milestoneFor, milestoneLines, openAuditFindings, recordMilestone } from '../scripts/milestone.mjs';
import { inTemplate, migratePlan, planMilestones, planState, planTemplate, PLAN_MARK, writeNewPlans } from '../scripts/plan.mjs';
import { HEADINGS } from '../scripts/plans.mjs';
import { chipOf, firmwareHint, headerOf, regionOf, romCandidates, serverEntry } from '../scripts/setup.mjs';
import { milestoneBlock, newGameSetup, planLine } from '../scripts/start.mjs';

const skip = !analysis.milestoneOf && 'these tools have no milestones';

function temp(t) {
    const root = mkdtempSync(join(tmpdir(), 'gaia-milestone-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    return root;
}
const write = (root, path, value) => { mkdirSync(join(root, path, '..'), { recursive: true }); writeFileSync(join(root, path), typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value, null, 2)); };

/** A report as metrics writes it, with what the milestone reads; `more` changes it */
const report = (more = {}) => ({
    format: 2, game: 'toy', region: 'us', date: '2026-12-27', folder: null, core: { version: null, build: null }, rom: { sha1: 'a'.repeat(40), size: 1000 },
    stage: 'started', test: 'pass', mapped: { bytes: 500, of: 1000, binary: 500, opaque: 0, arrays: 0 }, rawBlocks: { min: 64, count: 1, bytes: 500 },
    verified: { bytes: 100, byTrace: 0, byReference: 100, byCheck: 0, byReview: 0, byTwin: 0, disputed: 0 },
    documented: { bytes: 0, of: 1000, named: { labels: 1, of: 10 }, described: { blocks: 0, ofBlocks: 1, routines: 0, ofRoutines: 1 }, reviewed: { bytes: 0, people: 0, agents: 0 } },
    agreement: null, groups: {}, lists: { disputed: [], unfit: [], conflicts: [], unreferencedData: [], mixedFillers: [] }, unreferenced: { places: 0, bytes: 0 }, traces: [], cells: [], ...more,
});
const game = root => write(root, 'games/toy/game.json', { format: 1, id: 'toy', title: 'Toy', version: '0.1.0', credits: [], regions: { us: { sha1: 'a'.repeat(40) }, jp: { sha1: 'b'.repeat(40), extends: 'us' } } });

test('npm run milestone records boots into the report and its history; later reports keep it; --remove takes it back', { skip }, t => {
    const root = temp(t);
    game(root);
    write(root, 'metrics/toy/us.json', report());   // a report from before the milestones
    assert.equal(milestoneFor(root, 'toy', 'us').estimated, true);
    const r = recordMilestone(root, 'toy', 'us', 'boots', 'title screen at frame 300, mesen/raw/title.png', '2026-12-28');
    assert.deepEqual([r.milestone.reached, r.milestone.next, r.milestone.evidence.boots], ['M1', 'M2', { date: '2026-12-28', evidence: 'title screen at frame 300, mesen/raw/title.png' }]);
    assert.equal(readReport(root, 'toy', 'us').milestone.reached, 'M1');
    assert.equal(readHistory(root, 'toy', 'us').at(-1).milestone, 'M1', 'the history has the milestone');
    // the next report that the gate measures, made by tools that did not see the evidence: it stays
    const later = report({ date: '2026-12-29', milestone: { ...r.milestone, reached: 'M0', next: 'M1', rungs: r.milestone.rungs.map(x => x.id === 'M1' ? { id: 'M1', ok: false, now: 'not recorded' } : x), evidence: {} } });
    writeReport(root, later);
    assert.deepEqual([readReport(root, 'toy', 'us').milestone.evidence.boots.date, readReport(root, 'toy', 'us').milestone.reached], ['2026-12-28', 'M1']);
    assert.match(milestoneLines(root, 'toy', 'us').join('\n'), /^us: M1 Boots since 2026-12-28, next M2 Researched/);
    recordMilestone(root, 'toy', 'us', 'boots', null, '2026-12-30');
    assert.deepEqual([readReport(root, 'toy', 'us').milestone.reached, readReport(root, 'toy', 'us').milestone.evidence], ['M0', {}]);
    assert.throws(() => recordMilestone(root, 'toy', 'us', 'differences', 'x'), /extends none/);
    assert.throws(() => recordMilestone(root, 'toy', 'jp', 'boots', 'x'), /its ladder is M0, P1, P2/);
    assert.throws(() => recordMilestone(root, 'toy', 'us', 'boots', '  '), /say what was seen/);
    assert.throws(() => recordMilestone(root, 'toy', 'us', 'soon', 'x'), /no milestone to record/);
});

test('npm run commit says when a step crosses a milestone, and nothing for the first report with milestones', { skip }, t => {
    const root = temp(t);
    game(root);
    const facts = more => analysis.factsOf(report(more), { outsideCode: { bytes: 0, places: [] }, vectors: [], sanity: { wrong: 0, calledHex: 0 } });
    const m3 = analysis.milestoneOf(facts({ traces: ['us-a.json'], verified: { ...report().verified, byTrace: 50 } }), { date: '2026-12-28' });
    assert.equal(m3.reached, 'M4');
    write(root, 'metrics/toy/us.json', report({ traces: ['us-a.json'], verified: { ...report().verified, byTrace: 50 } }));   // before the milestones: estimated M4 with the counts below
    const last = { sanity: { us: { counts: { 'called-hex': 0 }, levels: { 'called-hex': 'wrong' } } } };
    assert.deepEqual(milestoneNews(root, 'toy', [report({ milestone: m3 })], last), []);
    write(root, 'metrics/toy/us.json', report({ milestone: { ...m3, reached: 'M3', next: 'M4' } }));
    assert.deepEqual(milestoneNews(root, 'toy', [report({ milestone: m3 })], last), ['us: milestone M4 reached: Code reached']);
    assert.deepEqual(milestoneNews(root, 'toy', [report()], last), [], 'a report without a milestone says nothing');
});

test('the plan template: one section per milestone, a Port section, milestone lines; a new game gets it with the shared files and mesen folders', t => {
    const regions = { us: {}, jp: { extends: 'us' } }, text = planTemplate({ id: 'zelda', title: 'Zelda', regions, thresholds: analysis.DEFAULT_THRESHOLDS });
    assert.ok(inTemplate(text));
    assert.equal(text.split('\n')[0], PLAN_MARK);
    assert.deepEqual(planMilestones(text), { us: 'M0', jp: 'M0' });
    for (const id of ['M0', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9']) assert.match(text, new RegExp(`^### ${id} `, 'm'));
    assert.match(text, /^## Port: jp \(extends us\)$/m);
    assert.match(text, /^### P1 Ported$/m);
    assert.match(text, /Evidence: \(record it: npm run milestone zelda us boots -- --evidence=/);
    assert.match(text, /Exit check: .*research\.md/);
    assert.equal((text.match(/^Open questions:$/gm) ?? []).length, 15);
    const root = temp(t), local = join(root, 'local/zelda');
    const files = { 'plans/requests.md': HEADINGS.request, 'plans/messages.md': HEADINGS.message, 'plans/feedback.md': HEADINGS.feedback };
    assert.deepEqual(writeNewPlans(local, { id: 'zelda', title: 'Zelda', regions: { us: {} }, headings: files }), ['plans/mapping-plan.md', 'plans/requests.md', 'plans/messages.md', 'plans/feedback.md', 'mesen/lib/', 'mesen/raw/']);
    assert.ok(existsSync(join(local, 'mesen/raw')));
    assert.match(readFileSync(join(local, 'plans/requests.md'), 'utf-8'), /^# Requests/);
    assert.deepEqual(writeNewPlans(local, { id: 'zelda', title: 'Zelda', regions: { us: {} }, headings: files }), [], 'nothing is written twice');
});

test('npm run new -- --plan moves an older plan into the template, word for word, and archives the old files', t => {
    const root = temp(t), local = join(root, 'local/dkc');
    write(local, 'plans/mapping-action-plan.md', '# Old plan\n\n- [ ] P3.1 type the boot code\n');
    write(local, 'plans/mapping/region-port-plan.md', '# Port\n');
    write(local, 'plans/revisit.md', '# Revisit\n');
    assert.deepEqual(planState(local).old.map(p => p.replaceAll('\\', '/').split('/plans/')[1]), ['mapping-action-plan.md', 'mapping/region-port-plan.md']);
    const moved = migratePlan(local, { id: 'dkc', title: 'DKC', regions: { us: {} }, date: '2026-12-28' });
    assert.equal(moved.length, 2);
    const text = readFileSync(join(local, 'plans/mapping-plan.md'), 'utf-8');
    assert.ok(inTemplate(text));
    assert.match(text, /## Earlier plan\n\nMoved here on 2026-12-28/);
    assert.ok(text.includes('### From plans/mapping-action-plan.md\n\n# Old plan\n\n- [ ] P3.1 type the boot code\n'));
    assert.ok(text.includes('### From plans/mapping/region-port-plan.md\n\n# Port\n'));
    assert.deepEqual(readdirSync(join(local, 'plans/archive')).sort(), ['mapping-action-plan.md', 'mapping-region-port-plan.md']);
    assert.ok(existsSync(join(local, 'plans/revisit.md')), 'revisit.md stays');
    const s = planState(local);
    assert.deepEqual([s.template, s.old.length], [true, 0]);
    assert.deepEqual(migratePlan(local, { id: 'dkc', title: 'DKC', regions: { us: {} } }), [], 'twice: nothing to do');
    // a mapping-plan.md that is not in the template moves too, below the new template
    const other = join(root, 'local/rs1');
    write(other, 'plans/mapping-plan.md', '# RS1 plan\n');
    migratePlan(other, { id: 'rs1', title: 'RS1', regions: { jp: {} }, date: '2026-12-28' });
    assert.ok(readFileSync(join(other, 'plans/mapping-plan.md'), 'utf-8').includes('### From plans/mapping-plan.md\n\n# RS1 plan\n'));
    assert.deepEqual(readdirSync(join(other, 'plans/archive')), ['mapping-plan.md']);
});

/** A LoROM of 512 KiB with a valid header */
function madeUpRom(title, chipset = 2, copier = false) {
    const rom = Buffer.alloc(0x80000), base = 0x7f00;
    rom.write(title.padEnd(21), base + 0xc0, 'latin1');
    rom.set([0x20, chipset, 9, 3, 1], base + 0xd5);
    rom.writeUInt16LE(0x1234 ^ 0xffff, base + 0xdc); rom.writeUInt16LE(0x1234, base + 0xde);
    return copier ? Buffer.concat([Buffer.alloc(512), rom]) : rom;
}

test('the header names the map, the chip and the firmware; the file name the region', () => {
    const h = headerOf(madeUpRom('SUPER MARIOKART', 5));
    assert.deepEqual([h.title, h.map, h.chipset, h.coprocessor, h.firmware], ['SUPER MARIOKART', 'LoROM', 5, 'DSP', 'DSP1B']);
    assert.match(firmwareHint(h), /install_firmware \{type: "DSP1B"\}/);
    assert.equal(firmwareHint(headerOf(madeUpRom('PLAIN'))), null);
    assert.deepEqual(chipOf(0x35), { coprocessor: 'SA-1', firmware: null });
    assert.deepEqual(chipOf(0xf5, 0x01), { coprocessor: 'ST010/ST011', firmware: 'ST010' });
    assert.deepEqual(headerOf(madeUpRom('X', 2, true)), { copier: true });
    assert.deepEqual([regionOf('Game (USA).sfc'), regionOf('Game (Japan).sfc'), regionOf('Game (Europe).sfc'), regionOf('game.sfc', { country: 0 })], ['us', 'jp', 'eu', 'jp']);
});

test('npm start <new game>: the environment, the ROM candidates next to the other ROMs, the server entry, the steps; it writes nothing', t => {
    const root = temp(t), roms = join(root, 'roms');
    write(root, 'roms/Other Game (USA).sfc', madeUpRom('OTHER GAME'));
    write(root, 'roms/Legend of Zelda, The (USA).sfc', madeUpRom('THE LEGEND OF ZELDA', 5));
    write(root, 'roms/Zelda (J).smc', madeUpRom('ZELDA', 2, true));
    write(root, 'roms/sub/Zelda (Europe).sfc', madeUpRom('ZELDA'));   // subfolders are not searched
    const env = { OTHER_US_ROM: join(roms, 'Other Game (USA).sfc'), npm_config_user_agent: 'npm/11.6.0 node/v24.21.0' };
    const found = romCandidates('zelda', env);
    assert.deepEqual(found.map(c => c.path.split('/').pop()), ['Legend of Zelda, The (USA).sfc', 'Zelda (J).smc']);
    const out = newGameSetup(root, 'zelda', env, { lookup: () => 'free' }).join('\n');
    assert.match(out, /^Setup for a new game: zelda \(there is no games\/zelda yet\)/);
    assert.match(out, /ok {3}Node \d+\.\d+\.\d+, npm 11\.6\.0/);
    assert.match(out, /FIX  No ZELDA_<REGION>_ROM in \.env\.local\. ROM files found next to the other ROMs:\n {9}.*Legend of Zelda, The \(USA\)\.sfc {3}524,288 bytes {2}SHA-1 [0-9a-f]{10}\.\.\. {2}"THE LEGEND OF ZELDA", LoROM, chipset 5 \(DSP\)\n {9}.*Zelda \(J\)\.smc .*a 512-byte copier header/);
    assert.match(out, /-> add this line to \.env\.local \(region us\): {2}ZELDA_US_ROM=.*Legend of Zelda, The \(USA\)\.sfc/);
    assert.match(out, /--   The ROM has a DSP chip: on the Mesen server, list_firmware, then install_firmware \{type: "DSP1B"\}/);
    assert.match(out, /"GaiaMesen-MCP-Zelda": \{ "command": "dotnet",/);
    assert.match(out, /--mcp-lib-dir=.*\/local\/zelda\/mesen\/lib", "--mcp-results-dir=.*\/local\/zelda\/mesen\/raw"/);
    assert.match(out, /get_capabilities \(serverVersion 0\.10\.1 or later/);
    assert.match(out, /GaiaMesen-MCP-<version>-win-x64\.zip of https:\/\/github\.com\/GaiaLabsDev\/GaiaMesen\/releases\/latest/);
    assert.match(out, /Make the game, in this order\n {2}1\. Choose the id now/);
    assert.match(out, / {2}3\. npm run new zelda us +games\/zelda, local\/zelda/);
    assert.match(out, / {2}6\. npm run commit zelda -- "zelda us: set up"/);
    assert.match(out, /Then read: AGENTS\.md, .* local\/zelda\/plans\/mapping-plan\.md$/);
    assert.ok(!existsSync(join(root, 'games')) && !existsSync(join(root, 'local')), 'it writes nothing');
    assert.match(newGameSetup(root, 'Zelda!', env, { lookup: () => 'free' }).join('\n'), /"Zelda!" is no id/);
    assert.deepEqual(serverEntry(root, 'super-metroid', {}, 'X.dll')[0], '"GaiaMesen-MCP-SuperMetroid": { "command": "dotnet",');
});

test('npm start shows the milestone, its exit check with the number now, the steps with the lines of the numbers, and the tools', { skip }, () => {
    const facts = analysis.factsOf(report({ traces: ['us-a.json'], verified: { ...report().verified, byTrace: 50, disputed: 5 }, lists: { ...report().lists, unreferencedData: [{ name: 'table_a', bytes: 900 }] } }),
        { outsideCode: { bytes: 48210, places: [{ name: 'binary_008000', at: 0x8000, bytes: 48210 }] }, vectors: [], sanity: { wrong: 0, calledHex: 0 } });
    const m = analysis.milestoneOf(facts, { date: '2026-12-28' });
    const lines = milestoneBlock('mariokart', 'us', m, report({ traces: ['t'], verified: { bytes: 1, disputed: 5 }, lists: { unreferencedData: [{ name: 'table_a', bytes: 900 }] } }), null);
    assert.equal(lines[0], 'Milestone: M3 Traced (since 2026-12-28) -> next: M4 Code reached');
    assert.equal(lines[1], 'Exit check: 0 executed bytes outside Code, the vectors in config.json that the CPU takes are labels, audit --sanity called-hex 0. Now: 48,210 executed bytes outside Code, in 1 part(s) (binary_008000 48,210)');
    assert.equal(lines[2], 'Next steps:');
    assert.match(lines[3], /^ {2}1\. npm run census -- <log\.cdl> --game=mariokart --region=us/);
    assert.match(lines.find(l => l.startsWith('Tools for this milestone')), /load_gaia_db, get_gaia_asm, trace_code, get_run_facts/);
    assert.deepEqual(lines.filter(l => l.startsWith('Also')), ['Also, for M5: 5 bytes disputed: settle them first (npm run metrics mariokart us)', 'Also, for M6: Largest data nothing refers to, mostly a missing link: table_a (900 bytes)']);
    assert.equal(planLine('local/x/plans/mapping-plan.md', { us: 'M3' }, { us: 'M3' }), 'Plan: local/x/plans/mapping-plan.md says us M3, the numbers say us M3');
    assert.match(planLine('p', { us: 'M2' }, { us: 'M3', jp: 'M0' }), /says us M2, jp -, the numbers say us M3, jp M0\. Correct the line "Milestone <region>:" of the plan where they differ \(us, jp\)/);
});

test('npm run milestone refuses M9 Finished while a message of the auditor marked wrong or misleading is open (D12)', { skip }, t => {
    const root = temp(t), local = join(root, 'local/toy');
    game(root);
    write(root, 'metrics/toy/us.json', report());
    write(root, 'metrics/toy/jp.json', report({ region: 'jp' }));
    const messages = entries => write(root, 'local/toy/plans/messages.md', `# Messages\n\n${entries.join('\n')}\n`);
    messages([
        '- [ ] M1 (2026-12-30): Audit A1: scripts print numbers', '  Report: local/toy/plans/audit/2026-12-30-us/report.md.',
        '- [ ] M2 (2026-12-30): [misleading] Audit A2: the note of Divide names the wrong register', '  Report: local/toy/plans/audit/2026-12-30-jp/report.md.',
        '- [x] M3 (2026-12-30): [wrong] Audit A3: settled', '  Done (2026-12-30): renamed',
    ]);
    assert.deepEqual(openAuditFindings(local, 'us'), [], 'an unmarked message, one of jp and a closed one do not count for us');
    assert.deepEqual(openAuditFindings(local, 'jp'), [{ id: 'M2', title: '[misleading] Audit A2: the note of Divide names the wrong register' }]);
    assert.throws(() => recordMilestone(root, 'toy', 'jp', 'finished', 'checklist answered', '2026-12-30', local), /M9 Finished of toy jp waits for the audit: 1 message\(s\).*M2 \[misleading\] Audit A2.*D12/);
    assert.match(milestoneLines(root, 'toy', 'jp', local).join('\n'), /!  M9 Finished waits for the audit: M2 \[misleading\]/);
    assert.doesNotMatch(milestoneLines(root, 'toy', 'us', local).join('\n'), /waits for the audit/);
    // a marked message that names no audit folder concerns every region; --remove is never refused
    messages(['- [ ] M4 (2026-12-30): [wrong] Audit: the hero table has 12 entries, not 16', '  Count the entries.']);
    assert.throws(() => recordMilestone(root, 'toy', 'us', 'finished', 'checklist answered', '2026-12-30', local), /M4 \[wrong\]/);
    assert.doesNotThrow(() => recordMilestone(root, 'toy', 'us', 'finished', null, '2026-12-30', local));
    assert.doesNotThrow(() => recordMilestone(root, 'toy', 'us', 'boots', 'title screen', '2026-12-30', local), 'other milestones do not wait');
});
