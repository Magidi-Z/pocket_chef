// test-connection.js
require('dotenv').config();
const supabase = require('./config/supabaseClient'); // Adjust path as needed

async function testConnection() {
  const { data, error } = await supabase
    .from('recipes')
    .select('*')
    .limit(1);

  if (error) {
    console.error('Connection error:', error.message);
  } else {
    console.log('Connection successful. Data:', data);
  }
}

testConnection();