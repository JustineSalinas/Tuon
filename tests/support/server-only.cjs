// Intentionally empty. `server-only` throws when imported outside a React
// Server build and the package is not installed (Next aliases it internally),
// so tests resolve it to this no-op to exercise the pure functions in server
// files directly. See tests/webhooks.test.mjs.
