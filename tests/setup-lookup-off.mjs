// Offline test runs: the company lookup (src/lookup.ts) answers "skipped" without any network call.
// Used by `npm test` so the existing suite stays deterministic. The live lookup is checked by the job harness.
globalThis.HELIX_LOOKUP_OFF = true;
// Servers that a test starts as a child process inherit this environment switch, so they never look anything up either.
process.env.HELIX_LOOKUP_OFF = '1';
