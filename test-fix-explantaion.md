# Test Fix Explanation
I ran into issues testing, getting errors about missing the `MONGODB_URI` when I tried to run tests. I asked Github copilot the find out what was not wroking, but it fixed the problem as well. This explains what it changed and why:


Here’s what changed and why:

Made app.js safe to import. It previously connected to MongoDB and called app.listen() at module load. Vitest imports the app before the test hooks run, so that connection happened before tests/setup.js supplied the memory-server URI. The app tried process.env.MONGODB_URI, found it unset, and reported MONGODB_URI is required. The app module now only configures and exports the Express app.

Kept normal server startup in server.js. That entry point already connects to the database and starts listening, so removing startup from app.js avoids duplicate responsibilities without removing production startup.

Connected both database clients in tests/setup.js. The tests seed data using the native MongoDB client, but the train and trip models query through Mongoose. They need to point at the same memory-server URI and database for seeded records to be visible to those routes.

Set the test database name and session secret before the app is imported. The trip model chooses its database when the module loads, and Express sessions need a secret. The test setup now provides deterministic test values; it still gets the MongoDB URI from Vitest’s injected MONGODB_TEST_URI.

Aligned trains.test.js with the endpoint’s response. The route returns { data, pagination }, not { trains: [...] }. Once the database connection worked, the old assertions failed on that mismatch, so they now check data.

Removed temporary connection-string logging from connect.js. That logging was useful while diagnosing the URI issue, but it printed the full connection string and was no longer needed.

The two test files now pass, and the modified files pass ESLint and git diff --check.