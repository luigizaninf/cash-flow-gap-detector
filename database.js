const Database = require('better-sqlite3');
const fs = require('node:fs');
const path = require('node:path');
const sample = require('./sample-data.json');
const {validateSettings,validateTransaction} = require('./finance');
function openDatabase(filename = path.join(__dirname,'cashflow.db')) {
  const db = new Database(filename);
  db.pragma('foreign_keys = ON');
  db.exec(fs.readFileSync(path.join(__dirname,'schema.sql'),'utf8'));
  return db;
}
function seedDatabase(db) {
  // Explicit reset, always inside one transaction; only fictional sample records.
  const settings = validateSettings(sample.settings).value;
  db.transaction(() => {
    db.prepare('DELETE FROM transactions').run();
    db.prepare('DELETE FROM forecast_settings').run();
    db.prepare('INSERT INTO forecast_settings(id,starting_balance_cents,start_date) VALUES (1,?,?)').run(settings.startingBalanceCents,settings.startDate);
    const insert = db.prepare('INSERT INTO transactions(description,scheduled_date,amount_cents,type) VALUES (?,?,?,?)');
    for (const row of sample.transactions) {
      const tx = validateTransaction(row).value;
      insert.run(tx.description,tx.scheduledDate,tx.amountCents,tx.type);
    }
  })();
}
module.exports = {openDatabase,seedDatabase};
