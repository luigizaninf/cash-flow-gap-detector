# Short recorded demonstration — about 3–4 minutes

Record the actual locally running app. Mac shortcut: Command+Shift+5 → Record Selected Portion → choose browser area → Record. Enable your microphone in Options if narrating. Stop from the menu bar. Upload to a service your instructor can access (for example your university OneDrive); set a working viewing permission and test the link while signed out if using an anyone-with-link permission. Include that actual link in the PDF report.

Before recording, restore the sample with the server stopped: npm run seed, then npm start. Keep the Terminal available to demonstrate a restart. Use the exact Nov1/Nov3 fictional example.

1. “This is my Cash Flow Gap Detector, a solo COP5818 project. It helps identify a shortage before payday. The frontend uses HTML, CSS and JavaScript, the backend is Express, and SQLite stores settings and transactions.”
2. Show settings700.00/start2026-11-01 and the two records: Rent1000 onNov1, Paycheck1500 onNov3. “700 minus1000 is negative300. Adding the paycheck gives1200. The expected first shortage isNov1 and I need300 more starting funds.” Show the matching summary and daily rows.
3. Click Rent Edit, change amount900, save. “The browser sends a PUT request; the server validates and updates SQLite, then recalculates the forecast.” Show additional funds200/ending1300. Restore Rent1000 and save, returning to300/1200.
4. Add temporary Boundary expense0.01 onNov2; show1199.99 ending. Delete it; show1200 again. This demonstrates create and delete as well as the accepted one-cent boundary.
5. Try adding Invalid, date2026-11-02, expense1.001. “The server rejects more than two decimal places. Inputs stay in the form, no transaction is added, and the original result remains.” Show the error. Reload to clear the unsaved invalid form.
6. Switch to Terminal, Control+C, npm start. Return to the browser and reload. “Both records and the same300 shortage and1200 ending balance remain after restarting, because SQLite is file-backed.”
7. “I kept the four proposed essential features and omitted the optional chart. Transactions are combined by day; intraday order, real banking and recurring payments are out of scope. ChatGPT/Codex assisted with implementation and testing; I reviewed and tested the workflow.”

Stop and save the recording. No separate slide deck is required. The final report must contain the real recording link, repository URL and final submitted commit, not placeholders.
