# Pocket Chef - Integrated Application

A complete web-based recipe management application with authentication, recipe browsing, shopping lists, profile management, and budget filtering.

## Features

- **User Authentication**: Sign up and login with email verification
- **Recipe Browser**: Search and filter recipes
- **Shopping List**: Create and manage shopping lists
- **Profile Management**: Manage user preferences and dietary needs
- **Budget Filtering**: Filter recipes based on budget constraints

## Installation

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables:
```bash
cp .env.example .env
```

3. Edit `.env` file with your Supabase credentials:
```
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
PORT=3000
```

## Running the Application

Start the server:
```bash
npm start
```

Or in development mode with auto-reload:
```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## Usage

1. Visit `http://localhost:3000` to sign up or login
2. After authentication, you'll be redirected to the dashboard
3. From the dashboard, you can access:
   - Recipe Browser
   - Shopping List
   - Profile Management
   - Budget Filtering

## Database Setup

Ensure your Supabase database has the following tables:
- `users` - User profiles
- `recipes` - Recipe data
- `shopping_lists` - Shopping list items

## Project Structure

```
pocket-chef-integrated/
├── public/           # Static files (HTML, CSS, JS)
├── server.js         # Main server file
├── package.json      # Dependencies
├── .env             # Environment variables
└── README.md        # This file
```

## API Endpoints

- `GET /` - Signup page
- `GET /login` - Login page
- `POST /signup` - User signup
- `POST /login` - User login
- `GET /dashboard` - Main dashboard (protected)
- `GET /recipes` - Recipe browser
- `GET /shopping-list` - Shopping list
- `GET /profile` - Profile management
- `GET /budget` - Budget filtering
- `GET /logout` - Logout user
