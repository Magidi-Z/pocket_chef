# Pocket Chef Backend API

A Node.js Express backend API for the Pocket Chef recipe application, providing recipe filtering, sorting, and search functionality with Supabase PostgreSQL integration.

## Prerequisites

Before running this application, make sure you have the following installed:

- **Node.js** (v14 or higher) - [Download here](https://nodejs.org/)
- **npm** (usually comes with Node.js)
- A **Supabase account** and project - [Sign up here](https://supabase.com/)

## Installation

1. Clone the repository and navigate to the backend folder (please note all commands and testing must be done in the correct folder):
```bash
git clone <your-repository-url>
cd pocket-chef-backend
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
   - Create a `.env` file in the root directory
   - Add your Supabase credentials:
```
SUPABASE_URL=your_supabase_project_url_here
SUPABASE_ANON_KEY=your_supabase_anon_key_here
```

4. Set up your Supabase database:
   - Create a `recipes` table with the following schema:
   ```sql
   CREATE TABLE recipes (
     recipe_id BIGSERIAL PRIMARY KEY,
     title VARCHAR NOT NULL,
     description TEXT,
     prep_time INTEGER,
     cook_time INTEGER,
     servings INTEGER,
     difficulty VARCHAR,
     allergens TEXT[],
     instructions TEXT[]
   );
   ```
   - Insert some sample data into the table

## Running the Application

Start the development server:
```bash
npm run dev
```

The API will be available at `http://localhost:3000`

## Testing

### Running Tests

Run unit tests:
```bash
npm test
```

Run tests with coverage report:
```bash
npm run test:coverage
```

Run tests in watch mode:
```bash
npm run test:watch
```

Run tests with verbose output:
```bash
npm run test:verbose
```

### Test Files

- **Unit Tests**: `tests/app.test.js` - Tests API endpoints with mocked dependencies
- **Integration Tests**: `tests/integration.test.js` - Tests that connect to the actual Supabase database

## API Endpoints

### Base URL
All endpoints are relative to `http://localhost:3000`
(replaces GET )

### Health Check
```
GET /
```
Returns a simple health check message.

### Get Recipes
```
GET /api/recipes
```
Returns all recipes with optional filtering, sorting, and search parameters.

#### Query Parameters

| Parameter | Type | Description | Example |
|-----------|------|-------------|---------|
| `maxPrepTime` | integer | Filter by maximum preparation time (minutes) | `?maxPrepTime=30` |
| `maxCookTime` | integer | Filter by maximum cook time (minutes) | `?maxCookTime=60` |
| `minServings` | integer | Filter by minimum servings | `?minServings=2` |
| `maxServings` | integer | Filter by maximum servings | `?maxServings=4` |
| `difficulty` | string | Filter by difficulty level (easy, medium, hard) | `?difficulty=easy` |
| `excludeAllergens` | string | Exclude recipes with these allergens (comma-separated) | `?excludeAllergens=dairy,gluten` |
| `includeAllergens` | string | Include only recipes with these allergens (comma-separated) | `?includeAllergens=nuts` |
| `search` | string | Search in title or description | `?search=pasta` |
| `sortBy` | string | Sort field (prepTime, cookTime, servings, name, difficulty, relevance) | `?sortBy=prepTime` |
| `sortOrder` | string | Sort direction (asc, desc) | `?sortOrder=desc` |

#### Sorting by Relevance

The relevance ranking algorithm calculates a score for each recipe based on how well it matches the provided filters. Recipes are then sorted from highest to lowest score.

**How it works:**
- Recipes that match all filters receive the highest scores
- Recipes that partially match filters receive moderate scores
- Recipes that don't match filters receive lower scores
- When no filters are provided, all recipes receive similar scores

The relevance scoring system works as follows:

1. Base Score: Each recipe starts with a score of 0.

2. Preparation Time Matching:

   - Recipes within the time limit get +20 points

   - Extra points for being well under the limit (+0.5 per minute under, up to +10)

   - Penalty for exceeding the limit (-2 per minute over, up to -30)

3. Cook Time Matching: Similar scoring to preparation time.

4. Servings Matching: Up to +15 points for matching serving size, decreasing with difference.

5. Difficulty Matching: +25 points for exact match, -5 for mismatch.

6. Allergen Handling:

   -30 points per excluded allergen

   +15 points per included allergen

7. Search Term Matching:

   +30 points for title match

   +15 points for description match

8. Default Behavior: When no filters are provided, prefers quicker recipes with fewer allergens.

The recipes are then sorted by this relevance score in descending order (highest score first).

**Example Requests for Relevance Sorting:**

1. **Filter by preparation time with relevance sorting:**
   ```
   http://localhost:3000/api/recipes?maxPrepTime=20&sortBy=relevance&sortOrder=desc
   ```
   *Returns recipes with preparation time ≤ 20 minutes, sorted by relevance*

2. **Exclude allergens with relevance sorting:**
   ```
   http://localhost:300/recipes?excludeAllergens=sesame&sortBy=relevance&sortOrder=desc
   ```
   *Returns recipes that don't contain sesame, sorted by relevance*

3. **Combined filters with relevance sorting:**
   ```
   http://localhost:3000/api/recipes?maxPrepTime=15&excludeAllergens=sesame&sortBy=relevance&sortOrder=desc
   ```
   *Returns recipes with prep time ≤ 15 minutes that don't contain sesame, sorted by relevance*

4. **Search with relevance sorting:**
   ```
   http://localhost:3000/api/recipes?search=udon&sortBy=relevance&sortOrder=desc
   ```
   *Returns recipes containing "udon" in title or description, sorted by relevance*

#### Additional Example Requests

1. Get all recipes:
```
http://localhost:3000/api/recipes
```

2. Filter by preparation time:
```
http://localhost:3000/api/recipes?maxPrepTime=20
```

3. Filter by difficulty and sort by preparation time:
```
http://localhost:3000/api/recipes?difficulty=easy&sortBy=prepTime&sortOrder=asc
```

4. Exclude allergens and filter by servings:
```
http://localhost:3000/api/recipes?excludeAllergens=dairy,gluten&minServings=2&maxServings=4
```

5. Search for recipes:
```
http://localhost:3000/api/recipes?search=chicken
```

6. Combine multiple filters:
```
http://localhost:3000/api/recipes?maxPrepTime=30&difficulty=medium&excludeAllergens=nuts&sortBy=cookTime&sortOrder=asc
```

## Project Structure

```
pocket-chef-backend/
├── config/
│   └── supabaseClient.js      # Supabase client configuration
├── algorithms/
│   ├── recipeFilter.js        # Recipe filtering logic
│   ├── recipeRanker.js        # Recipe sorting logic
│   └── validationSchemas.js   # Input validation schemas
├── routes/
│   └── recipes.js             # API routes for recipes
├── utils/
│   └── recipeMapper.js        # Data mapping utilities
├── tests/
│   ├── app.test.js           # Unit tests with mocked dependencies
│   └── integration.test.js   # Integration tests with real database
├── .env                      # Environment variables (not in version control)
├── .gitignore               # Git ignore rules
├── app.js                   # Express application setup
└── package.json             # Dependencies and scripts
```

## Troubleshooting

### Common Issues

1. **"Invalid API key" error**
   - Ensure your Supabase URL and API key are correct in the `.env` file
   - Verify you're using the `anon` public key, not the `service_role` key

2. **"Cannot connect to database" error**
   - Check your internet connection
   - Verify your Supabase project is active and not paused

3. **Tests failing**
   - Make sure your Supabase database has the correct schema and some data
   - Run `npm install` to ensure all dependencies are installed

4. **Port already in use**
   - Change the port in `app.js` if port 3000 is already in use

5. **Relevance sorting not working as expected**
   - Ensure you're providing filter parameters - relevance needs criteria to rank against
   - Check that your Supabase database contains the expected fields

### Getting Help

If you encounter issues not covered here, please:
1. Check the console for detailed error messages
2. Verify your Supabase database structure matches the expected schema
3. Ensure all environment variables are properly set

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make your changes and add tests
4. Run tests to ensure they pass: `npm test`
5. Commit your changes: `git commit -m 'Add feature'`
6. Push to the branch: `git push origin feature-name`
7. Submit a pull request