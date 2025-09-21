const request = require("supertest"); //Note to self or anyone who comes here. The test package is required
const app = require("./server.js");


// Example test
describe("POST /submit-details", () => {
  it("should insert a new user and return success", async () => {
    const response = await request(app)
      .post("/submit-details")
      .send({
        name: "Test User",
        username: "testuser",
        email: "test@example.com",
        password: "secret",
        choice: "option1"
      })
      .set("Content-Type", "application/x-www-form-urlencoded");

    expect(response.statusCode).toBe(200);
    expect(response.text).toContain("User saved successfully");
  });
});

//This script is meant to be called by running npm run alt_test.
