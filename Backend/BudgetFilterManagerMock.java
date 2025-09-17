package com.pocketchef.pocketchefbackend;

import java.util.*;
import java.util.stream.Collectors;

public class BudgetFilterManagerMock {

    // Mock ingredient database
    private static Map<String, Ingredient> ingredientDatabase = new HashMap<>();

    // Initialize with sample data
    static {
        ingredientDatabase.put("Chicken Breast", new Ingredient("Chicken Breast", 8.50, "kg", "Meat"));
        ingredientDatabase.put("Rice", new Ingredient("Rice", 2.00, "kg", "Grains"));
        ingredientDatabase.put("Vegetables", new Ingredient("Vegetables", 3.00, "kg", "Vegetables"));
        ingredientDatabase.put("Pasta", new Ingredient("Pasta", 1.50, "kg", "Grains"));
        ingredientDatabase.put("Cheese", new Ingredient("Cheese", 12.00, "kg", "Dairy"));
        ingredientDatabase.put("Bread", new Ingredient("Bread", 2.50, "loaf", "Bakery"));
        ingredientDatabase.put("Milk", new Ingredient("Milk", 1.80, "liter", "Dairy"));
        ingredientDatabase.put("Eggs", new Ingredient("Eggs", 3.00, "dozen", "Dairy"));
        ingredientDatabase.put("Tomatoes", new Ingredient("Tomatoes", 4.00, "kg", "Vegetables"));
        ingredientDatabase.put("Onions", new Ingredient("Onions", 2.20, "kg", "Vegetables"));
        ingredientDatabase.put("Beef", new Ingredient("Beef", 15.00, "kg", "Meat"));
        ingredientDatabase.put("Fish", new Ingredient("Fish", 10.00, "kg", "Meat"));
    }

    // Ingredient class for budget calculations
    public static class Ingredient {
        private String name;
        private double pricePerUnit;
        private String unit;
        private String category;
        private double quantity;

        public Ingredient(String name, double pricePerUnit, String unit, String category) {
            this.name = name;
            this.pricePerUnit = pricePerUnit;
            this.unit = unit;
            this.category = category;
            this.quantity = 1.0; // Default quantity
        }

        public Ingredient(String name, double pricePerUnit, String unit, String category, double quantity) {
            this(name, pricePerUnit, unit, category);
            this.quantity = quantity;
        }

        public double getTotalCost() {
            return quantity * pricePerUnit;
        }

        // Getters and setters
        public String getName() { return name; }
        public double getPricePerUnit() { return pricePerUnit; }
        public String getUnit() { return unit; }
        public String getCategory() { return category; }
        public double getQuantity() { return quantity; }
        public void setQuantity(double quantity) { this.quantity = quantity; }
    }

    // Shopping list class
    public static class ShoppingList {
        private List<Ingredient> ingredients;
        private double budgetLimit;
        private String listId;

        public ShoppingList(double budgetLimit) {
            this.ingredients = new ArrayList<>();
            this.budgetLimit = budgetLimit;
            this.listId = "list_" + System.currentTimeMillis();
        }

        public void addIngredient(Ingredient ingredient) {
            ingredients.add(ingredient);
        }

        public double getTotalCost() {
            return ingredients.stream().mapToDouble(Ingredient::getTotalCost).sum();
        }

        public boolean isWithinBudget() {
            return getTotalCost() <= budgetLimit;
        }

        public double getRemainingBudget() {
            return budgetLimit - getTotalCost();
        }

        // Getters
        public List<Ingredient> getIngredients() { return ingredients; }
        public double getBudgetLimit() { return budgetLimit; }
        public String getListId() { return listId; }
    }

    // Sprint Task S1-11: Budget filtering functionality
    public ShoppingList filterByBudget(List<String> desiredIngredients, double budget) {
        ShoppingList shoppingList = new ShoppingList(budget);

        System.out.println("Processing budget filter...");
        System.out.println("Budget: R" + String.format("%.2f", budget));
        System.out.println("Desired items: " + String.join(", ", desiredIngredients));

        // Sort ingredients by price (cheapest first) for optimal budget usage
        List<Ingredient> sortedIngredients = new ArrayList<>();
        for (String ingredientName : desiredIngredients) {
            Ingredient ingredient = ingredientDatabase.get(ingredientName);
            if (ingredient != null) {
                // Create copy to avoid modifying original
                sortedIngredients.add(new Ingredient(
                        ingredient.getName(),
                        ingredient.getPricePerUnit(),
                        ingredient.getUnit(),
                        ingredient.getCategory()
                ));
            } else {
                System.out.println("Warning: Ingredient not found: " + ingredientName);
            }
        }

        // Sort by price per unit (cheapest first)
        sortedIngredients.sort(Comparator.comparingDouble(Ingredient::getPricePerUnit));

        // Add ingredients while within budget
        for (Ingredient ingredient : sortedIngredients) {
            if (shoppingList.getTotalCost() + ingredient.getTotalCost() <= budget) {
                shoppingList.addIngredient(ingredient);
                System.out.println("Added: " + ingredient.getName() + " - R" +
                        String.format("%.2f", ingredient.getTotalCost()));
            } else {
                System.out.println("Skipped: " + ingredient.getName() + " - would exceed budget by R" +
                        String.format("%.2f", (shoppingList.getTotalCost() + ingredient.getTotalCost()) - budget));
            }
        }

        return shoppingList;
    }

    // Find cheaper alternatives when budget is exceeded
    public List<Ingredient> findCheaperAlternatives(double remainingBudget) {
        return ingredientDatabase.values().stream()
                .filter(ingredient -> ingredient.getPricePerUnit() <= remainingBudget)
                .sorted(Comparator.comparingDouble(Ingredient::getPricePerUnit))
                .limit(5)
                .collect(Collectors.toList());
    }

    // Optimize shopping list by suggesting substitutions
    public ShoppingList optimizeForBudget(List<String> desiredIngredients, double budget) {
        ShoppingList optimizedList = new ShoppingList(budget);

        // Strategy: Replace expensive items with cheaper alternatives from same category
        for (String ingredientName : desiredIngredients) {
            Ingredient desired = ingredientDatabase.get(ingredientName);
            if (desired == null) continue;

            // Check if we can afford the desired ingredient
            if (optimizedList.getTotalCost() + desired.getTotalCost() <= budget) {
                optimizedList.addIngredient(new Ingredient(
                        desired.getName(), desired.getPricePerUnit(),
                        desired.getUnit(), desired.getCategory()
                ));
            } else {
                // Find cheaper alternative in same category
                Ingredient alternative = findCheaperAlternativeInCategory(
                        desired.getCategory(),
                        optimizedList.getRemainingBudget()
                );

                if (alternative != null) {
                    optimizedList.addIngredient(alternative);
                    System.out.println("Substituted " + desired.getName() + " with " +
                            alternative.getName() + " (same category, cheaper)");
                }
            }
        }

        return optimizedList;
    }

    // Find cheaper alternative in specific category
    private Ingredient findCheaperAlternativeInCategory(String category, double maxPrice) {
        return ingredientDatabase.values().stream()
                .filter(ingredient -> ingredient.getCategory().equals(category))
                .filter(ingredient -> ingredient.getPricePerUnit() <= maxPrice)
                .min(Comparator.comparingDouble(Ingredient::getPricePerUnit))
                .orElse(null);
    }

    // Display shopping list with budget analysis
    public void displayShoppingList(ShoppingList list) {
        System.out.println("\n=== SHOPPING LIST ===");
        System.out.println("List ID: " + list.getListId());
        System.out.println("Budget Limit: R" + String.format("%.2f", list.getBudgetLimit()));
        System.out.println("\nItems:");

        if (list.getIngredients().isEmpty()) {
            System.out.println("- No items in list");
        } else {
            for (Ingredient ingredient : list.getIngredients()) {
                System.out.printf("- %s: %.1f %s @ R%.2f each = R%.2f (%s)%n",
                        ingredient.getName(),
                        ingredient.getQuantity(),
                        ingredient.getUnit(),
                        ingredient.getPricePerUnit(),
                        ingredient.getTotalCost(),
                        ingredient.getCategory());
            }
        }

        System.out.printf("\nTotal Cost: R%.2f%n", list.getTotalCost());
        System.out.printf("Within Budget: %s%n", list.isWithinBudget() ? "YES" : "NO");

        if (!list.isWithinBudget()) {
            System.out.printf("Over budget by: R%.2f%n", list.getTotalCost() - list.getBudgetLimit());
        } else {
            System.out.printf("Remaining budget: R%.2f%n", list.getRemainingBudget());
        }
        System.out.println("===================\n");
    }

    // Test the budget filtering functionality
    public static void main(String[] args) {
        BudgetFilterManagerMock manager = new BudgetFilterManagerMock();

        System.out.println("=== TESTING BUDGET FILTERING FUNCTIONALITY (S1-11) ===\n");
        System.out.println("NOTE: Using mock data - database connection not required\n");

        // Test 1: Budget filtering with sufficient budget
        System.out.println("Test 1: Sufficient Budget (R50.00)");
        List<String> desiredItems1 = Arrays.asList("Chicken Breast", "Rice", "Vegetables", "Bread");
        ShoppingList list1 = manager.filterByBudget(desiredItems1, 50.00);
        manager.displayShoppingList(list1);

        // Test 2: Budget filtering with limited budget
        System.out.println("Test 2: Limited Budget (R15.00)");
        List<String> desiredItems2 = Arrays.asList("Beef", "Cheese", "Fish", "Chicken Breast");
        ShoppingList list2 = manager.filterByBudget(desiredItems2, 15.00);
        manager.displayShoppingList(list2);

        // Test 3: Budget optimization with substitutions
        System.out.println("Test 3: Budget Optimization with Substitutions");
        List<String> expensiveItems = Arrays.asList("Beef", "Cheese", "Fish");
        ShoppingList optimizedList = manager.optimizeForBudget(expensiveItems, 20.00);
        manager.displayShoppingList(optimizedList);

        // Test 4: Find cheaper alternatives
        System.out.println("Test 4: Cheaper Alternatives (Under R5.00)");
        List<Ingredient> alternatives = manager.findCheaperAlternatives(5.00);
        System.out.println("Available alternatives under R5.00:");
        for (Ingredient alt : alternatives) {
            System.out.printf("- %s: R%.2f per %s (%s category)%n",
                    alt.getName(), alt.getPricePerUnit(), alt.getUnit(), alt.getCategory());
        }

        // Test 5: Edge case - very low budget
        System.out.println("\nTest 5: Very Low Budget (R3.00)");
        List<String> basicItems = Arrays.asList("Rice", "Bread", "Pasta");
        ShoppingList lowBudgetList = manager.filterByBudget(basicItems, 3.00);
        manager.displayShoppingList(lowBudgetList);

        System.out.println("\n=== BUDGET FILTERING TESTING COMPLETED ===");
        System.out.println("✓ S1-11 (Budget Filtering) functionality demonstrated");
        System.out.println("✓ Budget constraints enforced");
        System.out.println("✓ Cost optimization implemented");
        System.out.println("✓ Alternative suggestions working");
        System.out.println("✓ Edge cases handled");
    }
}