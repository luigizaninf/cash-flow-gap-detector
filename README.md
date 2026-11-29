# Cash Flow Gap Detector

COP 5818 final project · Luigi Zanin Fighera · Solo group

## Purpose and essential features

Identify whether upcoming bills create a cash shortage before payday. This local-only fictional USD application saves forecast settings; adds, views, edits and deletes scheduled transactions; calculates 30 daily closing balances; and shows the first negative date, lowest closing balance, additional starting funds needed and ending balance.

Stack: HTML/CSS/JavaScript, Node.js/Express, file-backed SQLite (better-sqlite3). No React, login, bank connections, real payments, recurring transactions or external feeds. The optional chart was omitted to prioritize the proposed essential workflow. API URLs use the conventional /api prefix; the underlying proposed operations are unchanged.

## Installation and startup

Prerequisite: Node.js 24 or later with npm. Verified during preparation with Node 24.22.3. The student's PA2 setup already used Node 24.22.2. No configuration variables, .env or secrets are required.

Open a Terminal in the project folder (the one containing package.json):

```sh
npm ci
npm run seed
npm test
npm start
```

Open http://localhost:3000. The server listens on loopback only. Keep Terminal open. Control+C stops the server; npm start restarts it. An optional PORT environment variable changes the port; the default is 3000. Stop any earlier PA2 server using that port first.

On startup, schema.sql creates cashflow.db if missing, with empty tables. **npm run seed explicitly resets both tables to the fictional proposal example** in sample-data.json. Run it only when you want to discard local demo changes. Prefer stopping the server before seeding, then restarting. No database file is included in the source submission. Initialization and seeding are repeatable.

To start completely empty: stop the app, delete only this project's cashflow.db, then run npm start without seeding. The page shows an empty schedule and prompts for settings. To reproduce the main demo, stop the app, run npm run seed and npm start again.

## Fictional example and independent calculation

| Input | Date | USD |
| --- | --- | --- |
| Starting balance, before first-day transactions | 2026-11-01 | 700.00 |
| Rent, expense | 2026-11-01 | 1000.00 |
| Paycheck, income | 2026-11-03 | 1500.00 |

Independent expected arithmetic: 700 − 1000 = −300 on Nov 1–2; −300 + 1500 = 1200 on Nov 3–30. Expected first negative date Nov 1; lowest daily closing balance −$300; additional funds $300; ending balance $1200. Starting balance is before first-day transactions. Each day combines all its income and expenses; intraday order is not modeled.

## Money, dates and financial rules

API monetary inputs are decimal USD **strings** (for example {"amount":"1000.00"}), not binary floating-point amounts. The server checks the decimal syntax and bounds, splits dollars/fraction and converts directly into integer cents. Values with more than two decimals are rejected, not silently rounded. Stored amounts and all running-balance calculations are integer cents; formatting to two decimal places happens only for display. Zero starting balance and negative starting balance are allowed, bounded to ±$1,000,000. Transactions must be $0.01–$1,000,000 inclusive. Description is trimmed to 1–100 characters; type must be income or expense.

Dates must be real calendar dates in YYYY-MM-DD, years 1000–9999. Forecast start dates must leave room for the whole 30-day period. Dates advance using UTC calendar days, avoiding local daylight-saving shifts. The period includes start date through start+29 days. Transactions outside it remain stored and excluded; earlier transactions are not applied to the starting balance. The summary uses daily closing balances; additional funds = max(0, −lowest daily closing balance). A negative starting balance corrected by first-day income may produce no negative daily closing balances; intraday shortages are outside scope.

## Design and API

The single page has forecast settings, transaction form/list, shortage summary and a 30-row daily table. Browser actions call the JSON API. Successful changes trigger fresh GETs of saved settings, transactions and the forecast; the server is authoritative. User text is rendered with textContent. Feedback covers loading, success, empty data, validation and connection errors. Buttons are disabled while requests are pending and restored in finally. Inputs stay available after rejected requests. A network loss after a successful server commit can leave a save uncertain; inspect saved records before retrying.

| Method | Endpoint | Purpose / success |
| --- | --- | --- |
| GET | /api/health | Health JSON, 200 |
| GET | /api/settings | Saved settings or null, 200 |
| PUT | /api/settings | Validate and upsert singleton settings, 200 |
| GET | /api/transactions | List all transactions by date/id, 200 |
| POST | /api/transactions | Create one validated transaction, 201 |
| PUT | /api/transactions/:id | Replace editable fields on existing record, 200 |
| DELETE | /api/transactions/:id | Delete existing record, 204 with no body |
| GET | /api/forecast | 30 days and summary from saved records, 200 |

Errors use JSON {"error":"useful message"}. Invalid input, malformed JSON and invalid IDs return 400; missing transactions/unknown API routes return 404; absent settings make forecast return 400; oversized requests return 413; unexpected failures use generic 500. Parameterized SQL prevents input from being concatenated into queries. Failed validation cannot modify saved records.

| Table | Fields and rules |
| --- | --- |
| forecast_settings | id primary key constrained to 1; starting_balance_cents integer within bounds; start_date required |
| transactions | id generated primary key; trimmed description 1–100 chars; scheduled_date; positive bounded integer amount_cents; income/expense CHECK |

There is no foreign key between these two independent tables: the app has one settings record and one transaction collection. Changing settings changes the forecast, not the saved transactions. Results are derived rather than stored separately.

One complete workflow: Add Rent submits description/date/type/dollar string from the form → Express parses JSON → server validates and converts to cents → a bound prepared INSERT writes SQLite → the API responds 201 with the saved row → the browser requests transactions and forecast → the API reads SQLite and calculates daily balances → the page shows the saved expense and $300 shortage.

## Testing and fresh-copy verification

```sh
npm test
```

The Node test runner executes six automated test cases. These include actual HTTP requests to an ephemeral local Express server using a temporary file-backed SQLite database, plus forecast/validation/date tests. They do not use or delete cashflow.db. The HTTP test stops the server, closes and reopens the same database, restarts the server, and compares the complete forecast. Expected results are explicit constants calculated independently of application outputs.

See docs/TEST_PLAN.md for the eight report checks, expected results, manual screenshot instructions and actual automated observations. See docs/DEMO_SCRIPT.md for the recording steps. Before final submission, run the installation commands in a fresh extraction and confirm the seeded $300 shortage and $1200 ending balance. Record only observed browser results in the final report.

## GitHub and individual contribution

Repository: https://github.com/luigizaninf/cash-flow-gap-detector

Existing Issues: #1 Express/SQLite setup; #2 settings/forms; #3 transaction management/database; #4 forecast; #5 testing/demo. Continue these issues, use an implementation branch and a self-reviewed pull request, then merge and identify the actual final commit in the report. Do not represent unpushed preparation work as published GitHub history. Solo responsibility: Luigi reviews, runs and tests the completed workflow, checks the report and records the demonstration. AI-generated implementation assistance must be acknowledged rather than claimed as independently handwritten work.

## Learning, sources and AI assistance

The investigated concept is calendar arithmetic: using UTC dates and validating round-trip YYYY-MM-DD dates prevents impossible dates and daylight-saving date shifts. Tests include a leap day and month transition.

Sources: COP 5818 lectures and class examples; Express API (https://expressjs.com/en/5x/api.html); better-sqlite3 API (https://github.com/WiseLibs/better-sqlite3/blob/master/docs/api.md); MDN Date reference (https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date); Node test runner (https://nodejs.org/api/test.html).

AI disclosure: ChatGPT/Codex assisted with planning, implementation, test code, debugging and documentation. The student must review the implementation, perform the local browser checks and recording, and be able to explain the data flow and financial calculation. Follow any additional syllabus disclosure requirements. The P1 proposal also acknowledged brainstorming assistance from other AI tools.

## Known limitations

Local, single-user fictional USD only; no authentication or production deployment. No bank integration, holidays, recurring items or live feeds. Transactions are netted by date; no intraday payment order is modeled. Forecast horizon is fixed at 30 days and is not financial advice. A small manual/automated test set demonstrates core coverage rather than every possible case. Optional chart deliberately omitted. Source ZIP must exclude node_modules, .git, local databases and secrets.
