// app.js

//new for Supabase
require('dotenv').config();

const express = require('express');
const app = express();
const PORT = 3000;

// --- MIDDLEWARE ---
// This allows us to parse JSON bodies in requests (important for later!)
app.use(express.json());
// This allows us to read data from URL query parameters (e.g., ?diet=vegetarian)
app.use(express.urlencoded({ extended: true }));

// --- IMPORT ROUTES ---
// Import our recipes route file
const recipesRoute = require('./routes/recipes');

// --- USE ROUTES ---
// Tell the app to use the recipes route for all requests to /api/recipes
app.use('/api/recipes', recipesRoute);

// A simple root endpoint
app.get('/', (req, res) => {
  res.send('Pocket Chef Server is Running! Go to /api/recipes');
});

// // Start the server
// app.listen(PORT, () => {
//   console.log(`Pocket Chef backend server running on http://localhost:${PORT}`);
// });

// // app.js (modified at the end)
// // ... your existing code ...

// Only start the server if not in test environment
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Pocket Chef backend server running on http://localhost:${PORT}`);
  });
}

module.exports = app; // Make sure to export app for testing