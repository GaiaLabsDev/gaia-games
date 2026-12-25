// Finds the warnings in the output of a gaia-core or gaia-analysis command that succeeded.
//
// gaia-core writes its warnings to stderr, and nothing else goes there when a command succeeds. The mapping tools and
// `npm run check` start each one with "!". Two reports of gaia-core are ordinary lines on stdout.
const MARKED = /^\s*! /;
const REPORTED = /^\s*moved, their place is taken: |^No artifacts, /;

/** The warning lines of both streams, without empty lines and indent-only differences; the order is kept. */
export function warningsOf(stdout = '', stderr = '') {
    const lines = text => text.split(/\r?\n/).map(l => l.trimEnd()).filter(Boolean);
    return [...lines(stdout).filter(l => MARKED.test(l) || REPORTED.test(l)), ...lines(stderr)];
}
