CREATE TABLE Users (
    user_id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    allergies TEXT[], -- array of allergens
    dietary_preferences TEXT[] -- vegan, keto, etc.
);

CREATE TABLE Recipes (
    recipe_id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    cook_time INT, -- minutes
    diet_tags TEXT[], -- vegetarian, gluten-free, etc.
    instructions TEXT
);

CREATE TABLE Ingredients (
    ingredient_id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    allergen BOOLEAN DEFAULT FALSE
);

CREATE TABLE RecipeIngredients (
    recipe_id INT REFERENCES Recipes(recipe_id) ON DELETE CASCADE,
    ingredient_id INT REFERENCES Ingredients(ingredient_id) ON DELETE CASCADE,
    quantity VARCHAR(50), -- e.g. "2 cups"
    PRIMARY KEY (recipe_id, ingredient_id)
);

CREATE TABLE ShoppingLists (
    list_id SERIAL PRIMARY KEY,
    user_id INT REFERENCES Users(user_id) ON DELETE CASCADE,
    budget NUMERIC(10,2)
);

CREATE TABLE ShoppingListItems (
    list_id INT REFERENCES ShoppingLists(list_id) ON DELETE CASCADE,
    ingredient_id INT REFERENCES Ingredients(ingredient_id),
    quantity VARCHAR(50),
    checked BOOLEAN DEFAULT FALSE,
    PRIMARY KEY (list_id, ingredient_id)
);