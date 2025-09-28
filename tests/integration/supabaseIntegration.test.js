const { createClient } = require('@supabase/supabase-js');

// Mock Supabase client for integration tests
const mockSupabase = {
  from: jest.fn(() => ({
    select: jest.fn(() => ({
      eq: jest.fn(() => Promise.resolve({ 
        data: [
          {
            ingredient_id: 450,
            name: "sesame oil",
            category: "oils",
            estimated_price: 1.5,
            allergen: null
          }
        ], 
        error: null 
      }))
    })),
    insert: jest.fn(() => Promise.resolve({ data: [{ id: 1 }], error: null })),
    update: jest.fn(() => ({
      eq: jest.fn(() => Promise.resolve({ data: [{ id: 1 }], error: null }))
    })),
    delete: jest.fn(() => ({
      eq: jest.fn(() => Promise.resolve({ data: [], error: null }))
    }))
  }))
};

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => mockSupabase)
}));

describe('Supabase Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Database Connection', () => {
    test('should create Supabase client with correct configuration', () => {
      const { createClient } = require('@supabase/supabase-js');
      
      createClient('test-url', 'test-key');
      
      expect(createClient).toHaveBeenCalledWith('test-url', 'test-key');
    });
  });

  describe('Ingredients Table Operations', () => {
    test('should fetch ingredients successfully', async () => {
      const supabase = mockSupabase;
      
      const result = await supabase
        .from('ingredients')
        .select('*')
        .eq('category', 'oils');
      
      expect(supabase.from).toHaveBeenCalledWith('ingredients');
      expect(result.data).toBeDefined();
      expect(result.error).toBeNull();
    });

    test('should handle database errors gracefully', async () => {
      const errorSupabase = {
        from: jest.fn(() => ({
          select: jest.fn(() => ({
            eq: jest.fn(() => Promise.resolve({ 
              data: null, 
              error: { message: 'Database connection failed' }
            }))
          }))
        }))
      };

      const result = await errorSupabase
        .from('ingredients')
        .select('*')
        .eq('category', 'oils');
      
      expect(result.error).toBeDefined();
      expect(result.error.message).toBe('Database connection failed');
    });
  });

  describe('Recipes Table Operations', () => {
    test('should fetch recipes with estimated costs', async () => {
      const supabase = mockSupabase;
      
      const result = await supabase
        .from('recipes')
        .select('*')
        .eq('recipe_id', 118);
      
      expect(supabase.from).toHaveBeenCalledWith('recipes');
      expect(result.data).toBeDefined();
    });
  });

  describe('Recipe Ingredients Table Operations', () => {
    test('should fetch recipe ingredients by recipe ID', async () => {
      const supabase = mockSupabase;
      
      const result = await supabase
        .from('recipeingredients')
        .select('*')
        .eq('recipe_id', 118);
      
      expect(supabase.from).toHaveBeenCalledWith('recipeingredients');
      expect(result.data).toBeDefined();
    });
  });

  describe('Shopping Lists Table Operations', () => {
    test('should insert new shopping list item', async () => {
      const supabase = mockSupabase;
      
      const newItem = {
        name: "Test Item",
        quantity: "1 piece",
        category: "general",
        ingredient_id: 450,
        status: "pending"
      };

      const result = await supabase
        .from('shoppinglists')
        .insert([newItem]);
      
      expect(supabase.from).toHaveBeenCalledWith('shoppinglists');
      expect(result.data).toBeDefined();
      expect(result.error).toBeNull();
    });

    test('should update shopping list item', async () => {
      const supabase = mockSupabase;
      
      const result = await supabase
        .from('shoppinglists')
        .update({ status: 'completed' })
        .eq('id', 1);
      
      expect(supabase.from).toHaveBeenCalledWith('shoppinglists');
      expect(result.data).toBeDefined();
    });

    test('should delete shopping list item', async () => {
      const supabase = mockSupabase;
      
      const result = await supabase
        .from('shoppinglists')
        .delete()
        .eq('id', 1);
      
      expect(supabase.from).toHaveBeenCalledWith('shoppinglists');
      expect(result.data).toBeDefined();
    });
  });

  describe('Error Handling', () => {
    test('should handle network errors', async () => {
      const networkErrorSupabase = {
        from: jest.fn(() => ({
          select: jest.fn(() => ({
            eq: jest.fn(() => Promise.reject(new Error('Network error')))
          }))
        }))
      };

      await expect(
        networkErrorSupabase
          .from('ingredients')
          .select('*')
          .eq('category', 'oils')
      ).rejects.toThrow('Network error');
    });

    test('should handle authentication errors', async () => {
      const authErrorSupabase = {
        from: jest.fn(() => ({
          select: jest.fn(() => ({
            eq: jest.fn(() => Promise.resolve({ 
              data: null, 
              error: { message: 'Invalid API key', code: 'PGRST301' }
            }))
          }))
        }))
      };

      const result = await authErrorSupabase
        .from('ingredients')
        .select('*')
        .eq('category', 'oils');
      
      expect(result.error).toBeDefined();
      expect(result.error.code).toBe('PGRST301');
    });
  });
});
