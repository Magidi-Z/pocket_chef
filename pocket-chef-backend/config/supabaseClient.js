// config/supabaseClient.js

// 1. Import the functions we need from the Supabase SDK
const { createClient } = require('@supabase/supabase-js');

// 2. Read our environment variables that we set in the .env file
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

// 3. Check if the variables exist. If not, throw a clear error.
if (!supabaseUrl) {
  throw new Error('Supabase URL is missing. Please check your .env file.');
}
if (!supabaseKey) {
  throw new Error('Supabase Anon Key is missing. Please check your .env file.');
}

// 4. Create and export the Supabase client.
// This single client will be used across our application to make requests to the database.
const supabase = createClient(supabaseUrl, supabaseKey);

module.exports = supabase;