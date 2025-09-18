const pg = require('pg');

const pool = new pg.Pool({
  connectionString: 'postgresql://postgres.lwbkawzduezxdccnflil:PocketChefEPE@aws-1-ap-southeast-2.pooler.supabase.com:6543/postgres',
  ssl: {
    rejectUnauthorized: false
  }
});

module.exports = pool;