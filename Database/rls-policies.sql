-- Sets up Row Level Security for Pocket Chef DB

-- Helper function tracks which user is logged in
CREATE OR REPLACE FUNCTION set_current_user(username TEXT)
RETURNS VOID AS $$
BEGIN
    PERFORM set_config('app.current_user', username, false); -- current_user = username (results not captured)
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function matches username to user_id
CREATE OR REPLACE FUNCTION get_current_user_id()
RETURNS INTEGER AS $$
DECLARE
    current_username TEXT;
BEGIN
    current_username := current_setting('app.current_user', true); -- Gets username set by set_current_user
    IF current_username IS NULL THEN -- null check
        RETURN NULL;
    END IF;
    RETURN (SELECT user_id FROM users WHERE username = current_username); -- Maps username to user_id
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

ALTER TABLE users ENABLE ROW LEVEL SECURITY; -- Enables RLS

-- Clear all for safety 
DROP POLICY IF EXISTS "Anonymous login lookup" ON users;
DROP POLICY IF EXISTS "Users view own profile" ON users;
DROP POLICY IF EXISTS "Users create own profile" ON users;
DROP POLICY IF EXISTS "Users update own profile" ON users;
DROP POLICY IF EXISTS "Users delete own profile" ON users;

-- RLS policies for Users
-- 1. Anon lookup username for login
CREATE POLICY "Anonymous login lookup" ON users
FOR SELECT TO anon 
USING (true);

-- 2. Logged in users see view their own profile
CREATE POLICY "Users view own profile" ON users
FOR SELECT TO authenticated 
USING (
    user_id = get_current_user_id()
);

-- 3. Users can create profiles
CREATE POLICY "Users create own profile" ON users
FOR INSERT TO anon, authenticated 
WITH CHECK (true);

-- 4. Users can only update own profile
CREATE POLICY "Users update own profile" ON users
FOR UPDATE TO authenticated 
USING (
    user_id = get_current_user_id()
)
WITH CHECK (
    user_id = get_current_user_id()
);

-- 5. Users can only delete own profile
CREATE POLICY "Users delete own profile" ON users
FOR DELETE TO authenticated 
USING (
    user_id = get_current_user_id()
);

-- RLS policies for Recipes
-- Same structure as RLS ploicies for Users
ALTER TABLE recipes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated read recipes" ON recipes;
DROP POLICY IF EXISTS "Block anon recipe access" ON recipes;

-- 1. Authenticated users can read all recipes
CREATE POLICY "Authenticated read recipes" ON recipes
FOR SELECT TO authenticated 
USING (true);

-- 2. Block anon access to recipes
CREATE POLICY "Block anon recipe access" ON recipes
FOR ALL TO anon 
USING (false);

-- RLS policies for Ingredients
-- Same structure as RLS policies for Users, Recipes
ALTER TABLE ingredients ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated read ingredients" ON ingredients;
DROP POLICY IF EXISTS "Block anon ingredient access" ON ingredients;

-- 1. Authenticated users can read all ingredients
CREATE POLICY "Authenticated read ingredients" ON ingredients
FOR SELECT TO authenticated 
USING (true);

-- 2. Block anonymous access to ingredients
CREATE POLICY "Block anon ingredient access" ON ingredients
FOR ALL TO anon 
USING (false);

-- RLS policies for RecipeIngredients
-- Same structure as RLS policies for Users, Recipes, Ingredients
ALTER TABLE recipeingredients ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated read recipe ingredients" ON recipeingredients;
DROP POLICY IF EXISTS "Block anon recipe ingredients" ON recipeingredients;

-- 1. Authenticated users can read recipe ingredients
CREATE POLICY "Authenticated read recipe ingredients" ON recipeingredients
FOR SELECT TO authenticated 
USING (true);

-- 2. Block anonymous access
CREATE POLICY "Block anon recipe ingredients" ON recipeingredients
FOR ALL TO anon 
USING (false);

-- RLS policies for ShoppingLists
-- Same structure as RLS policies for Users, Recipes, Ingredients, RecipeIngredients
ALTER TABLE shoppinglists ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users read own shopping lists" ON shoppinglists;
DROP POLICY IF EXISTS "Users create own shopping lists" ON shoppinglists;
DROP POLICY IF EXISTS "Users update own shopping lists" ON shoppinglists;
DROP POLICY IF EXISTS "Users delete own shopping lists" ON shoppinglists;
DROP POLICY IF EXISTS "Block anon shopping lists" ON shoppinglists;

-- 1. Users can read own shopping lists
CREATE POLICY "Users read own shopping lists" ON shoppinglists
FOR SELECT TO authenticated 
USING (
    user_id = get_current_user_id()
);

-- 2. Users can create own shopping lists
CREATE POLICY "Users create own shopping lists" ON shoppinglists
FOR INSERT TO authenticated 
WITH CHECK (
    user_id = get_current_user_id()
);

-- 3. Users can update own shopping lists
CREATE POLICY "Users update own shopping lists" ON shoppinglists
FOR UPDATE TO authenticated 
USING (
    user_id = get_current_user_id()
)
WITH CHECK (
    user_id = get_current_user_id()
);

-- 4. Users can delete own shopping lists
CREATE POLICY "Users delete own shopping lists" ON shoppinglists
FOR DELETE TO authenticated 
USING (
    user_id = get_current_user_id()
);

-- 5. Block anonymous access
CREATE POLICY "Block anon shopping lists" ON shoppinglists
FOR ALL TO anon 
USING (false);