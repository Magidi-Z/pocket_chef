# Shopping List Generator

A modern, responsive shopping list application built with HTML, CSS, Node.js, and Supabase. This application allows users to create, manage, and organize their shopping lists with categories, quantities, and completion status.

## Features

- ✅ Add items with name, quantity, and category
- ✅ Mark items as completed or pending
- ✅ Edit item details (name and quantity)
- ✅ Delete individual items
- ✅ Clear all items at once
- ✅ Filter by category and status
- ✅ Real-time statistics (total, completed, pending items)
- ✅ Responsive design for mobile and desktop
- ✅ Beautiful modern UI with smooth animations
- ✅ Persistent storage with Supabase

## Tech Stack

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Backend**: Node.js with Express
- **Database**: Supabase (PostgreSQL)
- **Styling**: Custom CSS with modern design patterns
- **Icons**: Font Awesome

## Prerequisites

Before running this application, make sure you have:

1. Node.js (v14 or higher) installed
2. A Supabase account and project
3. npm or yarn package manager

## Setup Instructions

### 1. Clone or Download the Project

```bash
cd /path/to/your/project
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to your project's SQL Editor
3. Run the SQL commands from `supabase_schema.sql` to create the database schema
4. Go to Settings > API to get your project URL and anon key

### 4. Environment Configuration

1. Copy the `env.example` file to `.env`:
   ```bash
   cp env.example .env
   ```

2. Edit the `.env` file with your Supabase credentials:
   ```
   SUPABASE_URL=your_supabase_project_url
   SUPABASE_ANON_KEY=your_supabase_anon_key
   PORT=3000
   ```

### 5. Run the Application

#### Development Mode (with auto-reload)
```bash
npm run dev
```

#### Production Mode
```bash
npm start
```

### 6. Access the Application

Open your browser and navigate to:
```
http://localhost:3000
```

## API Endpoints

The application provides the following REST API endpoints:

- `GET /api/items` - Get all shopping items
- `POST /api/items` - Add a new item
- `PUT /api/items/:id` - Update an item
- `DELETE /api/items/:id` - Delete a specific item
- `DELETE /api/items` - Clear all items

## Database Schema

The `shopping_items` table includes the following fields:

- `id` - Primary key (auto-increment)
- `name` - Item name (required)
- `quantity` - Item quantity (default: 1)
- `category` - Item category (default: 'general')
- `status` - Item status ('pending' or 'completed')
- `created_at` - Timestamp when item was created
- `updated_at` - Timestamp when item was last updated

## Categories

The application supports the following item categories:

- General
- Fruits
- Vegetables
- Dairy
- Meat
- Bakery
- Beverages
- Snacks
- Household
- Other

## Project Structure

```
shopping_list_generator/
├── public/
│   ├── index.html          # Main HTML file
│   ├── styles.css          # CSS styles
│   └── script.js           # Frontend JavaScript
├── server.js               # Express server
├── package.json            # Node.js dependencies
├── supabase_schema.sql     # Database schema
├── env.example             # Environment variables template
└── README.md              # This file
```

## Customization

### Adding New Categories

1. Update the category options in `public/index.html`
2. Add corresponding CSS styles in `public/styles.css` if needed
3. Update the database schema if you want to enforce specific categories

### Styling Modifications

The CSS is organized with clear sections:
- Base styles and reset
- Component-specific styles
- Responsive design
- Animation and transitions

### Backend Extensions

The Express server in `server.js` can be extended with:
- User authentication
- Item sharing between users
- Export/import functionality
- API rate limiting
- Data validation middleware

## Troubleshooting

### Common Issues

1. **Database Connection Error**
   - Verify your Supabase URL and API key in the `.env` file
   - Ensure your Supabase project is active

2. **Port Already in Use**
   - Change the PORT in your `.env` file
   - Or kill the process using the port: `lsof -ti:3000 | xargs kill`

3. **CORS Issues**
   - The server includes CORS middleware for cross-origin requests
   - If issues persist, check your browser's developer console

### Getting Help

If you encounter any issues:

1. Check the browser's developer console for JavaScript errors
2. Check the server logs for backend errors
3. Verify your Supabase project configuration
4. Ensure all dependencies are properly installed

## License

This project is open source and available under the MIT License.

## Contributing

Contributions are welcome! Please feel free to submit issues and pull requests to improve this application.
