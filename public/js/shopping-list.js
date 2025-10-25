// Pocket Chef Shopping List Application
class ShoppingListApp {
    constructor() {
        this.items = [];
        this.recipes = [];
        this.filteredRecipes = [];
        this.ingredients = [];
        this.currentFilter = '';
        this.currentStatusFilter = '';
        this.selectedRecipes = [];
        this.selectedAllergies = [];
        this.userPreferences = {};
        this.allergenAlternatives = [];
        this.budgetFilter = null;
        this.init();
    }

    init() {
        this.bindEvents();
        // Skip loading items from database for simplified version
        this.loadRecipes();
        this.loadIngredients();
    }

    bindEvents() {
        // Add item form
        document.getElementById('addItemForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addItem();
        });


        // Generate list button
        document.getElementById('generateListBtn').addEventListener('click', () => {
            this.generateShoppingList();
        });

        // Export button
        document.getElementById('exportBtn').addEventListener('click', () => {
            this.exportList();
        });

        // Clear all button
        document.getElementById('clearAllBtn').addEventListener('click', () => {
            this.clearAllItems();
        });

        // Allergy checkboxes
        document.querySelectorAll('.allergy-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                this.updateSelectedAllergies();
            });
        });

        // Budget filter
        document.getElementById('filterBudgetBtn').addEventListener('click', () => {
            this.filterRecipesByBudget();
        });

        // Budget input enter key
        document.getElementById('budgetInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.filterRecipesByBudget();
            }
        });

        // Filter controls
        document.getElementById('categoryFilter').addEventListener('change', (e) => {
            this.currentFilter = e.target.value;
            this.renderItems();
        });

        document.getElementById('statusFilter').addEventListener('change', (e) => {
            this.currentStatusFilter = e.target.value;
            this.renderItems();
        });
    }

    // Allergy Methods
    updateSelectedAllergies() {
        this.selectedAllergies = [];
        document.querySelectorAll('.allergy-checkbox:checked').forEach(checkbox => {
            this.selectedAllergies.push(checkbox.value);
        });
        // Re-render items to update allergy warnings
        this.renderItems();
    }

    getIngredientAllergens(ingredientName) {
        const allergenMap = {
            'dairy': ['parmesan', 'mature cheddar', 'mild cheddar', 'mozzarella', 'butter', 'light coconut yogurt'],
            'eggs': ['eggs'],
            'gluten': ['flour tortillas'],
            'soy': ['low salt soy sauce'],
            'sesame': ['sesame oil'],
            'mustard': ['mustard powder', 'american mustard', 'dijon mustard'],
            'shellfish': ['raw frozen prawns'],
            'coconut': ['light coconut milk', 'light coconut yogurt']
        };

        const detectedAllergens = [];
        const lowerName = ingredientName.toLowerCase();
        
        for (const [allergenType, ingredients] of Object.entries(allergenMap)) {
            if (ingredients.some(ingredient => lowerName.includes(ingredient.toLowerCase()))) {
                detectedAllergens.push(allergenType);
            }
        }
        
        return detectedAllergens;
    }

    hasAllergicIngredient(item) {
        const ingredientAllergens = this.getIngredientAllergens(item.name);
        return ingredientAllergens.some(allergen => this.selectedAllergies.includes(allergen));
    }

    getConflictingAllergens(item) {
        const ingredientAllergens = this.getIngredientAllergens(item.name);
        return ingredientAllergens.filter(allergen => this.selectedAllergies.includes(allergen));
    }

    // API Methods

    async loadRecipes() {
        try {
            // Add cache-busting parameter to ensure fresh data
            const response = await fetch(`/api/recipes?t=${Date.now()}`);
            if (!response.ok) throw new Error('Failed to load recipes');
            
            this.recipes = await response.json();
            this.filteredRecipes = [...this.recipes]; // Initialize filtered recipes with all recipes
            this.renderRecipes();
        } catch (error) {
            this.showNotification('Error loading recipes: ' + error.message, 'error');
        }
    }

    async loadIngredients() {
        try {
            const response = await fetch('/api/ingredients');
            if (!response.ok) throw new Error('Failed to load ingredients');
            
            this.ingredients = await response.json();
        } catch (error) {
            this.showNotification('Error loading ingredients: ' + error.message, 'error');
        }
    }

    async addItem() {
        const name = document.getElementById('itemName').value.trim();
        const quantity = parseInt(document.getElementById('itemQuantity').value) || 1;
        const category = document.getElementById('itemCategory').value;

        if (!name) {
            this.showNotification('Please enter an item name', 'error');
            return;
        }

        // Add item to local array
        const newItem = {
            id: Date.now() + Math.random(), // Temporary ID
            name,
            quantity,
            category,
            status: 'pending'
        };
        
        this.items.unshift(newItem);
        this.renderItems();
        this.updateStats();
        this.clearForm();
        this.showNotification('Item added successfully!', 'success');
    }

    updateItem(id, updates) {
        // Update item in local array
        const index = this.items.findIndex(item => item.id === id);
        if (index !== -1) {
            this.items[index] = { ...this.items[index], ...updates };
            this.renderItems();
            this.updateStats();
        }
    }

    deleteItem(id) {
        if (!confirm('Are you sure you want to delete this item?')) {
            return;
        }

        // Remove item from local array
        this.items = this.items.filter(item => item.id !== id);
        this.renderItems();
        this.updateStats();
        this.showNotification('Item deleted successfully!', 'success');
    }

    clearAllItems() {
        if (!confirm('Are you sure you want to clear all items? This action cannot be undone.')) {
            return;
        }

        // Clear local array
        this.items = [];
        this.renderItems();
        this.updateStats();
        this.showNotification('All items cleared!', 'success');
    }

    // Simple Shopping List Generation
    async generateShoppingList() {
        if (this.selectedRecipes.length === 0) {
            this.showNotification('Please select at least one recipe first!', 'error');
            return;
        }

        try {
            const response = await fetch(`/api/generate-shopping-list?t=${Date.now()}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    recipeIds: this.selectedRecipes
                }),
            });

            if (!response.ok) throw new Error('Failed to generate shopping list');

            const result = await response.json();
            
            // Clear existing items first
            this.items = [];
            
            // Add generated items to the list
            for (const item of result.shoppingList) {
                this.addGeneratedItem(item);
            }

            this.showNotification(
                `Generated ${result.totalItems} items! Estimated cost: R${result.estimatedCost.toFixed(2)}`, 
                'success'
            );
        } catch (error) {
            this.showNotification('Error generating shopping list: ' + error.message, 'error');
        }
    }


    addGeneratedItem(item) {
        // Add item directly to local list without database call
        const newItem = {
            id: Date.now() + Math.random(), // Temporary ID
            name: item.name,
            quantity: item.quantity,
            category: item.category,
            status: 'pending',
            estimated_price: item.estimated_price,
            allergen: item.allergen || false
        };
        
        this.items.unshift(newItem);
        this.renderItems();
        this.updateStats();
    }

    renderRecipes() {
        const recipeGrid = document.getElementById('recipeGrid');
        
        if (this.filteredRecipes.length === 0) {
            if (this.budgetFilter !== null) {
                recipeGrid.innerHTML = '<div class="no-results">No recipes found within your budget. Try increasing your budget or clearing the filter.</div>';
            } else {
                recipeGrid.innerHTML = '<div class="loading">No recipes available</div>';
            }
            return;
        }

        recipeGrid.innerHTML = this.filteredRecipes.map(recipe => `
            <div class="recipe-card" data-recipe-id="${recipe.recipe_id}">
                <i class="fas fa-utensils"></i>
                <h3>${this.escapeHtml(recipe.title)}</h3>
                <p>${this.escapeHtml(recipe.description || 'Delicious recipe')}</p>
                <div class="recipe-cost">R${recipe.estimated_cost ? recipe.estimated_cost.toFixed(2) : '0.00'}</div>
                <button class="btn btn-secondary" onclick="app.selectRecipe(${recipe.recipe_id})">Select</button>
            </div>
        `).join('');
    }

    selectRecipe(recipeId) {
        const card = document.querySelector(`[data-recipe-id="${recipeId}"]`);
        const button = card.querySelector('button');
        
        if (this.selectedRecipes.includes(recipeId)) {
            // Deselect recipe
            this.selectedRecipes = this.selectedRecipes.filter(r => r !== recipeId);
            card.classList.remove('selected');
            button.textContent = 'Select';
            button.classList.remove('btn-success');
            button.classList.add('btn-secondary');
        } else {
            // Select recipe
            this.selectedRecipes.push(recipeId);
            card.classList.add('selected');
            button.textContent = 'Selected';
            button.classList.remove('btn-secondary');
            button.classList.add('btn-success');
        }
    }


    exportList() {
        const listData = {
            title: 'Pocket Chef Shopping List',
            generated: new Date().toLocaleString(),
            selectedRecipes: this.selectedRecipes,
            items: this.items.map(item => ({
                name: item.name,
                quantity: item.quantity,
                category: item.category,
                status: item.status
            }))
        };

        // Create downloadable JSON file
        const dataStr = JSON.stringify(listData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `pocket-chef-list-${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        
        URL.revokeObjectURL(url);
        this.showNotification('Shopping list exported successfully!', 'success');
    }

    // UI Methods
    renderItems() {
        const itemsList = document.getElementById('itemsList');
        const emptyState = document.getElementById('emptyState');

        // Filter items
        let filteredItems = this.items;
        
        if (this.currentFilter) {
            filteredItems = filteredItems.filter(item => item.category === this.currentFilter);
        }
        
        if (this.currentStatusFilter) {
            filteredItems = filteredItems.filter(item => item.status === this.currentStatusFilter);
        }

        if (filteredItems.length === 0) {
            itemsList.innerHTML = '';
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';
        itemsList.innerHTML = filteredItems.map(item => this.createItemHTML(item)).join('');
    }

    createItemHTML(item) {
        const statusClass = item.status === 'completed' ? 'completed' : '';
        const categoryClass = `category-${item.category}`;
        
        // Check for user-selected allergies
        const hasUserAllergy = this.hasAllergicIngredient(item);
        const conflictingAllergens = this.getConflictingAllergens(item);
        
        let allergyWarning = '';
        if (hasUserAllergy && conflictingAllergens.length > 0) {
            const allergenText = conflictingAllergens.join(', ');
            allergyWarning = `<span class="user-allergy-warning" title="Contains ${allergenText} - you selected this as an allergy">⚠️ ${allergenText}</span>`;
        }
        // Remove the else if clause - no warning for allergens not selected by user
        
        const priceInfo = item.estimated_price ? `<span class="item-price">R${item.estimated_price.toFixed(2)}</span>` : '';
        
        return `
            <li class="item ${statusClass} ${hasUserAllergy ? 'allergic-item' : ''}" data-id="${item.id}">
                <div class="item-info">
                    <input type="checkbox" 
                           class="item-checkbox" 
                           ${item.status === 'completed' ? 'checked' : ''}
                           onchange="app.toggleComplete(${item.id})">
                    <span class="item-name">${this.escapeHtml(item.name)} ${allergyWarning}</span>
                    <span class="item-quantity">${item.quantity}</span>
                    <span class="item-category">${item.category}</span>
                    ${priceInfo}
                </div>
                <div class="item-actions">
                    <button class="btn-edit" onclick="app.editItem(${item.id})" title="Edit item">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-delete" onclick="app.deleteItem(${item.id})" title="Delete item">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </li>
        `;
    }

    toggleComplete(id) {
        const item = this.items.find(item => item.id === id);
        if (!item) return;

        const newStatus = item.status === 'completed' ? 'pending' : 'completed';
        this.updateItem(id, { status: newStatus });
    }

    editItem(id) {
        const item = this.items.find(item => item.id === id);
        if (!item) return;

        const newName = prompt('Edit item name:', item.name);
        if (newName === null || newName.trim() === '') return;

        const newQuantity = prompt('Edit quantity:', item.quantity);
        if (newQuantity === null) return;

        const quantity = parseInt(newQuantity);
        if (isNaN(quantity) || quantity < 1) {
            this.showNotification('Please enter a valid quantity', 'error');
            return;
        }

        this.updateItem(id, { 
            name: newName.trim(), 
            quantity: quantity 
        });
    }

    updateStats() {
        const totalItems = this.items.length;
        const completedItems = this.items.filter(item => item.status === 'completed').length;
        const pendingItems = totalItems - completedItems;

        document.getElementById('totalItems').textContent = totalItems;
        document.getElementById('completedItems').textContent = completedItems;
        document.getElementById('pendingItems').textContent = pendingItems;
    }

    clearForm() {
        document.getElementById('addItemForm').reset();
        document.getElementById('itemQuantity').value = 1;
    }

    showNotification(message, type = 'info') {
        const notification = document.getElementById('notification');
        notification.textContent = message;
        notification.className = `notification ${type}`;
        notification.classList.add('show');

        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }

    // Budget Filtering Methods
    filterRecipesByBudget() {
        const budgetInput = document.getElementById('budgetInput');
        const budgetStatus = document.getElementById('budgetStatus');
        const budget = parseFloat(budgetInput.value);

        if (!budget || budget <= 0) {
            this.clearBudgetFilter();
            return;
        }

        this.budgetFilter = budget;
        
        // Filter recipes within budget
        this.filteredRecipes = this.recipes.filter(recipe => 
            recipe.estimated_cost <= budget
        );

        // Update status message
        if (this.filteredRecipes.length === 0) {
            budgetStatus.textContent = `No recipes found within R${budget.toFixed(2)} budget.`;
            budgetStatus.className = 'budget-status error';
        } else if (this.filteredRecipes.length === this.recipes.length) {
            budgetStatus.textContent = `All ${this.recipes.length} recipes fit within your R${budget.toFixed(2)} budget!`;
            budgetStatus.className = 'budget-status success';
        } else {
            budgetStatus.textContent = `${this.filteredRecipes.length} of ${this.recipes.length} recipes fit within your R${budget.toFixed(2)} budget.`;
            budgetStatus.className = 'budget-status warning';
        }

        // Re-render recipes
        this.renderRecipes();
    }

    clearBudgetFilter() {
        this.budgetFilter = null;
        this.filteredRecipes = [...this.recipes];
        document.getElementById('budgetInput').value = '';
        document.getElementById('budgetStatus').textContent = '';
        document.getElementById('budgetStatus').className = 'budget-status';
        this.renderRecipes();
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Global function for recipe selection (called from HTML)
function selectRecipe(recipeId) {
    if (window.app) {
        window.app.selectRecipe(recipeId);
    }
}

// Initialize the app when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new ShoppingListApp();
});
