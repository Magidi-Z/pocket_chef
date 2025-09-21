// test-connection-detail.js
require('dotenv').config();

console.log('Environment variables:');
console.log('SUPABASE_URL:', process.env.SUPABASE_URL);
console.log('SUPABASE_ANON_KEY:', process.env.SUPABASE_ANON_KEY ? 'Present (first 10 chars): ' + process.env.SUPABASE_ANON_KEY.substring(0, 10) + '...' : 'MISSING');

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('ERROR: Missing Supabase URL or API key in environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testConnection() {
  console.log('\nTesting Supabase connection...');
  
  try {
    // Test a simple query
    const { data, error } = await supabase
      .from('recipes')
      .select('*')
      .limit(1);

    if (error) {
      console.error('Supabase error:', error);
      console.log('Error details:', error.details);
      console.log('Error hint:', error.hint);
      console.log('Error code:', error.code);
    } else {
      console.log('Success! Found', data.length, 'recipes');
      if (data.length > 0) {
        console.log('Sample recipe:', data[0]);
      }
    }
  } catch (err) {
    console.error('Unexpected error:', err);
  }
}

testConnection();