-- Updated to match the UML class diagram
-- 1. USER TABLE (Maps to UML User class)
CREATE TABLE Users (
    user_id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,           -- UML: username: String
    email VARCHAR(100) UNIQUE NOT NULL,             -- UML: email: String
    password_hash TEXT NOT NULL,                    -- UML: Authentication.encryptPassword()
    address TEXT,                                   -- UML: address: String
    phone_number VARCHAR(20),                       -- UML: phoneNumber: String
    allergies TEXT[] DEFAULT '{}',                  -- UML: allergies: List<String>
    dietary_preferences TEXT[] DEFAULT '{}',        -- UML: dietaryPreferences: List<String>
    available_ingredients TEXT[] DEFAULT '{}',      -- UML: availableIngredients: List<Ingredient> (simplified)
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP, -- UML: createdDate: Date
    is_active BOOLEAN DEFAULT TRUE                  -- UML: isActive: bool
);

-- 2. INGREDIENT TABLE (Maps to UML Ingredient class)
CREATE TABLE Ingredients (
    ingredient_id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,              -- UML: name: String
    category VARCHAR(50),                           -- UML: category: String
    estimated_price DECIMAL(10,2) DEFAULT 0.00,     -- UML: estimatedPrice: double
    allergen BOOLEAN DEFAULT FALSE                  -- UML: allergen flag (simplified)
);

-- 3. RECIPE TABLE (Maps to UML Recipe class)
CREATE TABLE Recipes (
    recipe_id SERIAL PRIMARY KEY,
    title VARCHAR(100) NOT NULL,                    -- UML: title: String
    description TEXT,                               -- UML: description: String
    prep_time INT,                                  -- UML: prepTime: int
    cook_time INT,                                  -- UML: cookTime: int
    servings INT DEFAULT 1,                         -- UML: servings: int
    difficulty VARCHAR(20) DEFAULT 'medium',        -- UML: difficulty: String
    allergens TEXT[] DEFAULT '{}',                  -- UML: allergens: List<String>
    instructions TEXT[] DEFAULT '{}',               -- UML: instructions: List<String>
);

-- 4. RECIPE_INGREDIENTS JUNCTION (Maps to Recipe.ingredients: List<Ingredient>)
CREATE TABLE RecipeIngredients (
    recipe_id INT REFERENCES Recipes(recipe_id) ON DELETE CASCADE,
    ingredient_id INT REFERENCES Ingredients(ingredient_id) ON DELETE CASCADE,
    quantity VARCHAR(50),                           -- UML: quantity: double + unit: String (combined)
    PRIMARY KEY (recipe_id, ingredient_id)
);

-- 5. SHOPPING_LIST TABLE (Maps to UML ShoppingList class)
CREATE TABLE ShoppingLists (
    list_id SERIAL PRIMARY KEY,
    user_id INT REFERENCES Users(user_id) ON DELETE CASCADE,  -- UML: userID: String
    total_estimated_cost DECIMAL(10,2) DEFAULT 0.00,          -- UML: totalEstimatedCost: double
    budget_limit DECIMAL(10,2),                               -- UML: budgetLimit: double
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,         -- UML: createdDate: Date
    items TEXT[] DEFAULT '{}'                                 -- UML: items: List<ShoppingItem> (simplified as array)
);