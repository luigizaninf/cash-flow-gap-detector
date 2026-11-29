# Eight report checks — expected results decided before running

Use the example in sample-data.json throughout the screenshots and recording. Automated results below were observed during preparation on Node 24.22.3. Browser results and screenshots must be added after local verification; do not claim a browser pass solely from an API test.

| ID | Input/action | Independently expected result | Automated actual result | Browser evidence |
| --- | --- | --- | --- | --- |
| T1 | Save starting balance 700.00/start 2026-11-01; add Rent expense 1000.00 on Nov 1 and Paycheck income 1500.00 on Nov 3 | Settings saved; 2 persistent records; both shown after refresh | Pass: actual HTTP/SQLite test saved settings and both records, 200/201 | Pending: screenshot 1, main page and transaction list |
| T2 | Inspect forecast for exact T1 records | Nov 1–2 −300; Nov 3–30 1200; first shortage Nov 1; lowest −300; extra 300; end 1200 | Pass: exact daily values/summary and 30-day period match independent constants | Pending: screenshot 2, summary and first daily rows |
| T3 | Edit rent from 1000 to 900, then restore 1000; add temporary 0.01 expense on Nov 2, then delete it | After edit: extra 200/end 1300; after restore end1200; with cent expense end1199.99; after delete end1200 | Pass: HTTP update/create/delete returns 200/201/204 and matching forecast values | Pending: manual form and Edit/Cancel/Delete check; restore proposal data |
| T4 | Leave description blank; submit amount 1.001 with description Invalid/date Nov 2/type expense; try invalid date through API | Required-field feedback; decimal amount rejected 400; no new row and original forecast unchanged; retain entered fields | Pass: server rejects blank/invalid decimal/date/body cases; no mutation | Pending: screenshot 3, server error for 1.001 and unchanged totals |
| T5 | Add Boundary expense of 0.01 on Nov 2; delete it afterwards; test upper amount1000000 and reject1000000.01 in unit tests | Minimum cent accepted; ending1199.99, then1200 after deletion; inclusive maximum accepted/excess rejected | Pass: actual HTTP accepted minimum; direct money tests confirm maximum and over-limit rejection | Pending: optional live minimum check included in T3 |
| T6 | Fresh empty database GETs; PUT and DELETE ID999999 | Empty transactions array, null settings, forecast400; missing transaction404 and no mutation | Pass: actual HTTP checked all; empty forecast with saved starting700 stays700 in unit test | Optional: automated result sufficient for API-only missing-record case |
| T7 | Start2028-02-28 balance1.00; expenses0.01 onFeb29 and0.02 onMar28; expenses9.99 onFeb27/Mar29 | 30 days endingMar28; ending0.97; two outside-period records ignored; impossible2026-02-29 rejected | Pass: explicit calendar/exclusion test matches | Automated calendar test; do not replace main demo dataset |
| T8 | Save proposal example; refresh; stop server; restart with npm start; reload | Same two rows, first shortageNov1, funds300 and ending1200 | Pass: actual server close/database reopen/server restart produces identical complete forecast | Pending: screenshot4, after restart; show restart in video |

## Fast local evidence sequence

1. Stop any PA2 server on port3000. Run npm ci, npm run seed, npm test, npm start.
2. Open http://localhost:3000. Verify $300 extra funds and $1200 ending. Capture main workflow/list and forecast summary/first daily rows (screenshots1/2).
3. Edit Rent to900 and confirm funds200/end1300. Click Edit then Cancel and confirm no request/data change. Restore Rent1000. Add/delete temporary Boundary0.01 expense and confirm1199.99 then1200.
4. Attempt an empty description; then enter Invalid/2026-11-02/expense/1.001 and click Add. Expect decimal validation error and retained input. Capture screenshot3 with feedback and unchanged forecast.
5. Reload (discarding invalid unsaved form), stop server with Control+C, run npm start, reload. Verify the same saved records and results. Capture screenshot4. This is also the recorded persistence demonstration.
6. A narrow browser view is a quick usability check; no screenshot is required if time is limited. Screenshot/recording data must be fictional, and no terminal secrets are used by this app.

Use Command+Shift+4 on Mac for screenshots. If the page is too large, Command+- zooms out. Label screenshots in the final report with T1, T2, T4 and T8. Do not mark failed or unperformed manual checks Pass.
