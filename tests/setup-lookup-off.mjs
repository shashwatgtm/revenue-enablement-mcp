// Offline test runs: the company lookup (src/lookup.ts) answers "skipped" without any network call.
// Used by `npm test` so the existing suite stays deterministic. The live lookup is checked by the job harness.
globalThis.HELIX_LOOKUP_OFF = true;
