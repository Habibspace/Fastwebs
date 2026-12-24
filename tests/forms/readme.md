# Forms review verification

The standard engine suite covers inventory and the HTTP boundaries. The additional local database integration exercise runs the exact candidate migration with PostgreSQL/WASM (PGlite), then runs the Edge request handler against real SQL and a fake mail provider. It creates no external accounts and does not connect to production.

Build the pure handler for Node with `tsc --ignoreConfig --target es2022 --module commonjs --skipLibCheck --lib es2022,dom --outDir /tmp/forms-edge-build supabase/functions/_shared/forms.ts`. Install PGlite in a separate temporary directory (not as a project dependency), then set `PGLITE_PACKAGE` to its absolute package directory and `FORMS_HANDLER` to the emitted `forms.js`. Run `node --test tests/forms/database.test.cjs`.
