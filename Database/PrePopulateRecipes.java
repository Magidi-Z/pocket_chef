import java.sql.*;
import java.io.File; 
import java.io.FileNotFoundException;                  
import java.util.Scanner; 

public class PrePopulateRecipes {
    public static void main(String[] args) {
        File recipes = new File("recipes.txt");
        String[] recipeString = new String[20]; 
        String[] ingredientsString = new String[200];  
        int recipeCount = 0, ingredientCount = 0;

        try(Scanner sc = new Scanner(recipes)){
            while(sc.hasNextLine()){
                String line = sc.nextLine();

                if(line.isEmpty()){
                    continue;
                }

                String[] parts = line.split("\\|");  
                if(parts.length == 8){
                    recipeString[recipeCount] = line;
                    recipeCount++;
                }
                else if(parts.length == 4){
                    ingredientsString[ingredientCount] = line;
                    ingredientCount++;
                }
            }
        }
        catch(FileNotFoundException fe){
            System.out.println("File not found!");
            return;
        }

        String url = "jdbc:postgresql://aws-1-ap-southeast-2.pooler.supabase.com:6543/postgres?user=postgres.lwbkawzduezxdccnflil&password=PocketChefEPE";
        try {
            Class.forName("org.postgresql.Driver");
            Connection conn = DriverManager.getConnection(url);
            Statement populate = conn.createStatement();

            int[] recipeIds = new int[recipeCount];

            for(int i = 0; i < recipeCount; i++){
                if(recipeString[i] != null){
                    String[] components = recipeString[i].split("\\|");

                    String title = components[0];
                    String description = components[1];
                    int prepTime = Integer.parseInt(components[2]);
                    int cookTime = Integer.parseInt(components[3]);
                    int servings = Integer.parseInt(components[4]);
                    String difficulty = components[5];
                    String allergensRaw = components[6];  
                    String instructionsRaw = components[7];  
                    String allergensArray = formatAllergens(allergensRaw);
                    String instructionsArray = formatInstructions(instructionsRaw);

                    String insertRecipe = "INSERT INTO Recipes (title, description, prep_time, cook_time, servings, difficulty, allergens, instructions) " +
                                        "VALUES ('" + escapeSQL(title) + "', '" + escapeSQL(description) + "', " +
                                        prepTime + ", " + cookTime + ", " + servings + ", '" + difficulty + "', " +
                                        allergensArray + ", " + instructionsArray + ") RETURNING recipe_id";
                    
                    ResultSet rs = populate.executeQuery(insertRecipe);
                    if(rs.next()){
                        recipeIds[i] = rs.getInt("recipe_id");
                    }
                    rs.close();
                }
            }
            
            for(int i = 0; i < ingredientCount; i++){
                if(ingredientsString[i] != null){
                    String[] components = ingredientsString[i].split("\\|", -1);
                    String name = components[0];
                    String category = components[2];
                    double price = Double.parseDouble(components[3]);
                    boolean isAllergen = isCommonAllergen(name);
                    
                    String insertIngredient = "INSERT INTO Ingredients (name, category, estimated_price, allergen) " +
                                            "VALUES ('" + escapeSQL(name) + "', '" + escapeSQL(category) + "', " + 
                                            price + ", " + (isAllergen ? "TRUE" : "FALSE") + ") " +
                                            "ON CONFLICT (name) DO NOTHING RETURNING ingredient_id";
                    
                    populate.executeQuery(insertIngredient);
                }
            }

            int ingredientsPerRecipe = ingredientCount / recipeCount;
            for(int i = 0; i < recipeCount; i++){
                if(recipeIds[i] > 0){
                    int startIdx = i * ingredientsPerRecipe;
                    int endIdx = Math.min(startIdx + ingredientsPerRecipe, ingredientCount);
                    
                    for(int j = startIdx; j < endIdx && j < ingredientCount; j++){
                        if(ingredientsString[j] != null){
                            String[] ingComponents = ingredientsString[j].split("\\|", -1);
                            String ingName = ingComponents[0];
                            String quantity = ingComponents[1];
                            
                            String getIngId = "SELECT ingredient_id FROM Ingredients WHERE name = '" + escapeSQL(ingName) + "'";
                            ResultSet ingRs = populate.executeQuery(getIngId);
                            if(ingRs.next()){
                                int ingredientId = ingRs.getInt("ingredient_id");
                                
                                String insertLink = "INSERT INTO RecipeIngredients (recipe_id, ingredient_id, quantity) " +
                                                  "VALUES (" + recipeIds[i] + ", " + ingredientId + ", '" + 
                                                  escapeSQL(quantity) + "') ON CONFLICT DO NOTHING";
                                populate.executeUpdate(insertLink);
                            }
                            ingRs.close();
                        }
                    }
                }
            }
            
            populate.close();
            conn.close();
            System.out.println("Database population complete!");
        } 
        catch (Exception e) {
            System.out.println("Error Occurred: " + e.getMessage());
            e.printStackTrace();
        }
    }
    
    private static String formatAllergens(String allergensRaw) {
        if (allergensRaw == null || allergensRaw.trim().isEmpty()) {
            return "ARRAY[]::TEXT[]";
        }

        String[] allergens = allergensRaw.split(",");
        StringBuilder array = new StringBuilder("ARRAY[");
        for (int i = 0; i < allergens.length; i++) {
            String allergen = allergens[i].trim();
            if (!allergen.isEmpty()) {
                array.append("'").append(escapeSQL(allergen)).append("'");
                if (i < allergens.length - 1) {
                    array.append(", ");
                }
            }
        }
        array.append("]::TEXT[]");
        return array.toString();
    }
      
    private static String formatInstructions(String instructionsRaw) {
        if (instructionsRaw == null || instructionsRaw.trim().isEmpty()) {
            return "ARRAY[]::TEXT[]";
        }
        
        String[] instructions = instructionsRaw.split(";");
        StringBuilder array = new StringBuilder("ARRAY[");
        for (int i = 0; i < instructions.length; i++) {
            String instruction = instructions[i].trim();
            if (!instruction.isEmpty()) {
                array.append("'").append(escapeSQL(instruction)).append("'");
                if (i < instructions.length - 1) {
                    array.append(", ");
                }
            }
        }
        array.append("]::TEXT[]");
        return array.toString();
    }

    private static String escapeSQL(String input) {
        if (input == null) return "";
        return input.replace("'", "''").replace("\\", "\\\\");
    }
    
    private static boolean isCommonAllergen(String ingredientName) {
        String lowerName = ingredientName.toLowerCase();
        String[] commonAllergens = {
            "eggs", "egg", 
            "dairy", "milk", "cheese", "parmesan", "cheddar", "mozzarella", "butter", "yogurt",
            "nuts", "peanut", "almond", "walnut", "cashew",
            "soy", "soy sauce", "low salt soy sauce",
            "wheat", "gluten", "flour",
            "fish", "salmon", "tuna", "cod",
            "shellfish", "shrimp", "prawn", "crab", "lobster",
            "sesame", "sesame oil",
            "mustard"
        };
        
        for (String allergen : commonAllergens) {
            if (lowerName.contains(allergen)) {
                return true;
            }
        }
        return false;
    }
}