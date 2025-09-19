//Testing the connection to the database, the password and the 
// url were tested here until here until it worked

const pg = require('pg');

async function testConnection() {
  const pool = new pg.Pool({
    // create the connection to the supabase database 
    connectionString: 'postgresql://postgres.lwbkawzduezxdccnflil:PocketChefEPE@aws-1-ap-southeast-2.pooler.supabase.com:6543/postgres',
    // ssl catch for unauthorized connections
    ssl: {
      rejectUnauthorized: false
    }
  });
  // main connection attempt
  try {
    const client = await pool.connect();
    console.log('GREEN LIGHT: CONNECTION IS A GO!');
    //query to confirm connections
    const result = await client.query('SELECT current_database(), current_user');
    console.log('Database:', result.rows[0].current_database);
    console.log('User:', result.rows[0].current_user);
    //list the available tables
    const tables = await client.query(`
      SELECT table_name FROM information_schema.tables 
      WHERE table_schema = 'public' ORDER BY table_name
    `);
    //print the available tables
    console.log('Available tables:', tables.rows.map(row => row.table_name));
    //release the client so that the use case can end the connection
    client.release();
    await pool.end();
    
  } catch (err) {
    console.error('Nee:', err.message);
    throw err;
  }
}

// Export the function
module.exports = testConnection;

// Also run directly if this file is executed
if (require.main === module) {
  testConnection();
}