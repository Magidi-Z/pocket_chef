package com.pocketchef.pocketchefbackend;

import java.time.LocalDateTime;
import java.util.*;

public class UserProfileManagerMock {

    // Mock database - in-memory storage
    private static Map<String, User> userDatabase = new HashMap<>();
    private static int userIdCounter = 1;

    // User class for mock data
    public static class User {
        private String userId;
        private String username;
        private String email;
        private String passwordHash;
        private List<String> allergies;
        private List<String> dietaryPreferences;
        private List<String> availableIngredients;
        private LocalDateTime createdDate;
        private boolean isActive;

        public User(String username, String email, String passwordHash) {
            this.userId = "user_" + userIdCounter++;
            this.username = username;
            this.email = email;
            this.passwordHash = passwordHash;
            this.allergies = new ArrayList<>();
            this.dietaryPreferences = new ArrayList<>();
            this.availableIngredients = new ArrayList<>();
            this.createdDate = LocalDateTime.now();
            this.isActive = true;
        }

        // Getters and setters
        public String getUserId() { return userId; }
        public String getUsername() { return username; }
        public String getEmail() { return email; }
        public List<String> getAllergies() { return allergies; }
        public void setAllergies(List<String> allergies) { this.allergies = allergies; }
        public List<String> getDietaryPreferences() { return dietaryPreferences; }
        public void setDietaryPreferences(List<String> dietaryPreferences) { this.dietaryPreferences = dietaryPreferences; }
        public List<String> getAvailableIngredients() { return availableIngredients; }
        public void setAvailableIngredients(List<String> availableIngredients) { this.availableIngredients = availableIngredients; }
        public LocalDateTime getCreatedDate() { return createdDate; }
        public boolean isActive() { return isActive; }
        public void setActive(boolean active) { isActive = active; }
    }

    // Create a test user (simulates database insert)
    public String createTestUser(String username, String email, String password) {
        User user = new User(username, email, "hashed_" + password);
        userDatabase.put(user.getUserId(), user);
        System.out.println("✓ Created test user: " + username + " with ID: " + user.getUserId());
        return user.getUserId();
    }

    // Sprint Task S1-5: Update user profile functionality
    public boolean updateUserProfile(String userId, List<String> allergies,
                                     List<String> dietaryPreferences, List<String> availableIngredients) {

        User user = userDatabase.get(userId);
        if (user == null) {
            System.out.println("✗ No user found with ID: " + userId);
            return false;
        }

        // Update profile data
        user.setAllergies(allergies != null ? new ArrayList<>(allergies) : new ArrayList<>());
        user.setDietaryPreferences(dietaryPreferences != null ? new ArrayList<>(dietaryPreferences) : new ArrayList<>());
        user.setAvailableIngredients(availableIngredients != null ? new ArrayList<>(availableIngredients) : new ArrayList<>());

        System.out.println("✓ Profile updated successfully for user: " + userId);
        return true;
    }

    // Display user profile
    public void displayUserProfile(String userId) {
        User user = userDatabase.get(userId);
        if (user == null) {
            System.out.println("✗ User not found: " + userId);
            return;
        }

        System.out.println("\n=== USER PROFILE ===");
        System.out.println("User ID: " + user.getUserId());
        System.out.println("Username: " + user.getUsername());
        System.out.println("Email: " + user.getEmail());
        System.out.println("Allergies: " + String.join(", ", user.getAllergies()));
        System.out.println("Dietary Preferences: " + String.join(", ", user.getDietaryPreferences()));
        System.out.println("Available Ingredients: " + String.join(", ", user.getAvailableIngredients()));
        System.out.println("Created: " + user.getCreatedDate());
        System.out.println("Active: " + user.isActive());
        System.out.println("==================\n");
    }

    // Validate profile update constraints (from SRS requirements)
    public boolean validateProfileUpdate(List<String> allergies, List<String> dietaryPreferences) {
        // REQ-10: Must allow updates to user profile
        if (allergies != null && allergies.size() > 20) {
            System.out.println("✗ Too many allergies specified (max 20)");
            return false;
        }

        if (dietaryPreferences != null && dietaryPreferences.size() > 10) {
            System.out.println("✗ Too many dietary preferences (max 10)");
            return false;
        }

        return true;
    }

    // Get all users (for admin functionality - relates to S1-6)
    public void displayAllUsers() {
        System.out.println("\n=== ALL USERS ===");
        if (userDatabase.isEmpty()) {
            System.out.println("No users in database");
        } else {
            for (User user : userDatabase.values()) {
                System.out.printf("ID: %s, Username: %s, Email: %s, Active: %s%n",
                        user.getUserId(), user.getUsername(), user.getEmail(), user.isActive());
            }
        }
        System.out.println("================\n");
    }

    // Test the profile update functionality
    public static void main(String[] args) {
        UserProfileManagerMock manager = new UserProfileManagerMock();

        System.out.println("=== TESTING PROFILE UPDATE FUNCTIONALITY (S1-5) ===\n");
        System.out.println("NOTE: Using mock data - database connection not required\n");

        // Create test users
        String userId1 = manager.createTestUser("testuser1", "test1@example.com", "password123");
        String userId2 = manager.createTestUser("testuser2", "test2@example.com", "password456");

        // Display initial profiles
        System.out.println("Initial profiles:");
        manager.displayUserProfile(userId1);

        // Test profile updates - Case 1: Valid update
        System.out.println("Test 1: Valid profile update");
        List<String> allergies = Arrays.asList("nuts", "dairy", "shellfish");
        List<String> dietaryPreferences = Arrays.asList("vegetarian", "gluten-free");
        List<String> availableIngredients = Arrays.asList("chicken", "rice", "vegetables", "pasta");

        if (manager.validateProfileUpdate(allergies, dietaryPreferences)) {
            manager.updateUserProfile(userId1, allergies, dietaryPreferences, availableIngredients);
            manager.displayUserProfile(userId1);
        }

        // Test profile updates - Case 2: Update with different data
        System.out.println("Test 2: Second profile update");
        List<String> newAllergies = Arrays.asList("eggs", "soy");
        List<String> newPreferences = Arrays.asList("vegan", "low-carb");
        List<String> newIngredients = Arrays.asList("tofu", "quinoa", "spinach");

        manager.updateUserProfile(userId1, newAllergies, newPreferences, newIngredients);
        manager.displayUserProfile(userId1);

        // Test profile updates - Case 3: Invalid user ID
        System.out.println("Test 3: Invalid user ID");
        manager.updateUserProfile("invalid_id", allergies, dietaryPreferences, availableIngredients);

        // Test profile updates - Case 4: Validation failure
        System.out.println("Test 4: Validation failure (too many allergies)");
        List<String> tooManyAllergies = Arrays.asList(
                "nuts", "dairy", "shellfish", "eggs", "soy", "wheat", "fish", "sesame",
                "mustard", "celery", "lupin", "molluscs", "peanuts", "tree_nuts",
                "milk", "lactose", "gluten", "corn", "chocolate", "strawberries", "tomatoes"
        );

        if (!manager.validateProfileUpdate(tooManyAllergies, dietaryPreferences)) {
            System.out.println("Update blocked due to validation failure");
        }

        // Display all users (admin view)
        manager.displayAllUsers();

        System.out.println("=== PROFILE UPDATE TESTING COMPLETED ===");
        System.out.println("✓ S1-5 (Profile Updates) functionality demonstrated");
        System.out.println("✓ Input validation implemented");
        System.out.println("✓ Error handling tested");
        System.out.println("✓ CRUD operations working with mock data");
    }
}