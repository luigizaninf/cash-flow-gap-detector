CREATE TABLE IF NOT EXISTS forecast_settings (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  starting_balance_cents INTEGER NOT NULL CHECK(typeof(starting_balance_cents) = 'integer' AND starting_balance_cents BETWEEN -100000000 AND 100000000),
  start_date TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  description TEXT NOT NULL CHECK(length(trim(description)) BETWEEN 1 AND 100),
  scheduled_date TEXT NOT NULL,
  amount_cents INTEGER NOT NULL CHECK(typeof(amount_cents) = 'integer' AND amount_cents BETWEEN 1 AND 100000000),
  type TEXT NOT NULL CHECK(type IN ('income', 'expense'))
);
CREATE INDEX IF NOT EXISTS transactions_date ON transactions(scheduled_date, id);
