-- SQL that outlines/used for the schema matching the SRS and group design 
-- Users table as per simplified UML stores user details such as authentication details and personal
CREATE TABLE Users (
    user_id SERIAL PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,          
    email TEXT UNIQUE NOT NULL,             
    password_hash TEXT NOT NULL,                   
    address TEXT,                                   
    phone_number TEXT,                       
    allergies TEXT[] DEFAULT '{}',                  
    dietary_preferences TEXT[] DEFAULT '{}',       
    available_ingredients TEXT[] DEFAULT '{}',      
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP, 
    is_active BOOLEAN DEFAULT TRUE                  
);

-- Ingredients table as per UML diagrams stores the ingredients for recipes
CREATE TABLE Ingredients (
    ingredient_id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,             
    category VARCHAR(50),                           
    estimated_price DECIMAL(10,2) DEFAULT 0.00,     
    allergen BOOLEAN DEFAULT FALSE                 
);

-- Recipe table stores prepopulated recipes 
CREATE TABLE Recipes (
    recipe_id SERIAL PRIMARY KEY,
    title VARCHAR(100) NOT NULL,                    
    description TEXT,                               
    prep_time INT,                                  
    cook_time INT,                                  
    servings INT DEFAULT 1,                         
    difficulty VARCHAR(20) DEFAULT 'medium',        
    allergens TEXT[] DEFAULT '{}',                  
    instructions TEXT[] DEFAULT '{}',               
);

-- RecipeIngredients table is the connection between the recipes and ingriedents table
CREATE TABLE RecipeIngredients (
    recipe_id INT REFERENCES Recipes(recipe_id) ON DELETE CASCADE,
    ingredient_id INT REFERENCES Ingredients(ingredient_id) ON DELETE CASCADE,
    quantity VARCHAR(50),                           
    PRIMARY KEY (recipe_id, ingredient_id)
);

-- Shopping list table stores users generated shopping lists
CREATE TABLE ShoppingLists (
    list_id SERIAL PRIMARY KEY,
    user_id INT REFERENCES Users(user_id) ON DELETE CASCADE,  
    total_estimated_cost DECIMAL(10,2) DEFAULT 0.00,          
    budget_limit DECIMAL(10,2),                               
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,         
    items TEXT[] DEFAULT '{}'                                 
);