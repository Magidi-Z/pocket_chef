const request = require('supertest');
const app = require('../app');

describe('Integration Tests with Supabase', () => {
  let server;

  beforeAll((done) => {
    server = app.listen(0, () => { // Use port 0 to get a random available port
      done();
    });
  });

  afterAll((done) => {
    server.close(done);
  });

  it('should connect to real database and return recipes', async () => {
    const response = await request(server).get('/api/recipes');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
  }, 10000); // 10 second timeout for database operations

  it('should apply filters to real data', async () => {
    const response = await request(server).get('/api/recipes?maxPrepTime=30');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    
    // All returned recipes should meet the filter criteria
    response.body.forEach(recipe => {
      expect(recipe.prepTime).toBeLessThanOrEqual(30);
    });
  }, 10000);
});