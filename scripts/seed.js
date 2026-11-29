const {openDatabase,seedDatabase} = require('../database');
const db = openDatabase();
seedDatabase(db); db.close();
console.log('Reset to fictional proposal example: $700 starting balance, $1000 rent, $1500 paycheck.');
