const pg = require('pg');

async function testConnection() {
  const pool = new pg.Pool({
    connectionString: 'postgresql://postgres.lwbkawzduezxdccnflil:PocketChefEPE@aws-1-ap-southeast-2.pooler.supabase.com:6543/postgres',
    ssl: {
      rejectUnauthorized: false
    }
  });

  try {
    const client = await pool.connect();
    console.log('✓ Database connection successful!');
    
    const result = await client.query('SELECT current_database(), current_user');
    console.log('Database:', result.rows[0].current_database);
    console.log('User:', result.rows[0].current_user);
    
    const tables = await client.query(`
      SELECT table_name FROM information_schema.tables 
      WHERE table_schema = 'public' ORDER BY table_name
    `);
    console.log('Available tables:', tables.rows.map(row => row.table_name));
    
    client.release();
    await pool.end();
    
  } catch (err) {
    console.error('✗ Database connection failed:', err.message);
    throw err;
  }
}

// Export the function
module.exports = testConnection;

// Also run directly if this file is executed
if (require.main === module) {
  testConnection();
}