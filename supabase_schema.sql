-- Shopping List Generator Database Schema
-- Run this SQL in your Supabase SQL editor

-- Create the shopping_items table
CREATE TABLE IF NOT EXISTS shopping_items (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    quantity INTEGER DEFAULT 1 CHECK (quantity > 0),
    category VARCHAR(50) DEFAULT 'general',
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create an index on category for faster filtering
CREATE INDEX IF NOT EXISTS idx_shopping_items_category ON shopping_items(category);

-- Create an index on status for faster filtering
CREATE INDEX IF NOT EXISTS idx_shopping_items_status ON shopping_items(status);

-- Create an index on created_at for ordering
CREATE INDEX IF NOT EXISTS idx_shopping_items_created_at ON shopping_items(created_at);

-- Enable Row Level Security (RLS)
ALTER TABLE shopping_items ENABLE ROW LEVEL SECURITY;

-- Create a policy that allows all operations for authenticated users
-- For a simple demo, we'll allow all operations without authentication
-- In production, you should implement proper authentication
CREATE POLICY "Allow all operations on shopping_items" ON shopping_items
    FOR ALL USING (true);

-- Create a function to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create a trigger to automatically update the updated_at column
CREATE TRIGGER update_shopping_items_updated_at 
    BEFORE UPDATE ON shopping_items 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Insert some sample data (optional)
INSERT INTO shopping_items (name, quantity, category) VALUES
    ('Milk', 2, 'dairy'),
    ('Bread', 1, 'bakery'),
    ('Apples', 6, 'fruits'),
    ('Chicken Breast', 1, 'meat'),
    ('Tomatoes', 4, 'vegetables'),
    ('Orange Juice', 1, 'beverages'),
    ('Cereal', 1, 'breakfast'),
    ('Eggs', 12, 'dairy'),
    ('Bananas', 8, 'fruits'),
    ('Rice', 2, 'general');
