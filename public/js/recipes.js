// Front-end JavaScript for Pocket Chef

class RecipeApp {
    constructor() {
        this.apiBaseUrl = '/api/recipes';
        this.init();
    }

    init() {
        // Add event listeners
        document.getElementById('search').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.searchRecipes();
            }
        });

        // Load recipes when page loads
        this.loadRecipes();
    }

    async loadRecipes(filters = {}) {
        this.showLoading();
        this.hideError();

        try {
            const queryString = this.buildQueryString(filters);
            const response = await fetch(`${this.apiBaseUrl}${queryString}`);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const recipes = await response.json();
            this.displayRecipes(recipes);
        } catch (error) {
            this.showError('Failed to load recipes. Please try again.');
            console.error('Error fetching recipes:', error);
        } finally {
            this.hideLoading();
        }
    }

    buildQueryString(filters = {}) {
        const params = new URLSearchParams();
        
        // Get values from form inputs
        const formFilters = this.getFormFilters();
        const allFilters = { ...formFilters, ...filters };
        
        // Add non-empty filters to query string
        Object.entries(allFilters).forEach(([key, value]) => {
            if (value !== null && value !== '' && value !== undefined) {
                if (Array.isArray(value) && value.length > 0) {
                    // Handle array parameters (like excludeAllergens)
                    params.append(key, value.join(','));
                } else {
                    params.append(key, value);
                }
            }
        });
        
        const queryString = params.toString();
        return queryString ? `?${queryString}` : '';
    }

    getFormFilters() {
        const filters = {
            difficulty: document.getElementById('difficulty').value || null,
            maxPrepTime: document.getElementById('maxPrepTime').value || null,
            maxCookTime: document.getElementById('maxCookTime').value || null,
            minServings: document.getElementById('minServings').value || null,
            sortBy: document.getElementById('sortBy').value || 'prepTime',
            search: document.getElementById('search').value || null
        };

        // Handle multiple select for allergens
        const excludeAllergensSelect = document.getElementById('excludeAllergens');
        const selectedAllergens = Array.from(excludeAllergensSelect.selectedOptions)
            .map(option => option.value);
        
        if (selectedAllergens.length > 0) {
            filters.excludeAllergens = selectedAllergens;
        }

        return filters;
    }

    displayRecipes(recipes) {
        const container = document.getElementById('recipesContainer');
        const countElement = document.getElementById('resultsCount');
        
        countElement.textContent = `Found ${recipes.length} recipe${recipes.length !== 1 ? 's' : ''}`;
        
        if (recipes.length === 0) {
            container.innerHTML = `
                <div class="no-results">
                    <i class="fas fa-search fa-3x"></i>
                    <h3>No recipes found</h3>
                    <p>Try adjusting your filters or search terms</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = recipes.map(recipe => this.createRecipeCard(recipe)).join('');
    }

    createRecipeCard(recipe) {
        const totalTime = (recipe.prepTime || 0) + (recipe.cookTime || 0);
        
        return `
            <div class="recipe-card">
                <div class="recipe-header">
                    <h3 class="recipe-title">${this.escapeHtml(recipe.name)}</h3>
                    <p class="recipe-description">${this.escapeHtml(recipe.description || 'No description available')}</p>
                </div>
                
                <div class="recipe-meta">
                    <div class="meta-item">
                        <i class="fas fa-clock"></i>
                        <span>Prep: ${recipe.prepTime || 0}min</span>
                    </div>
                    <div class="meta-item">
                        <i class="fas fa-fire"></i>
                        <span>Cook: ${recipe.cookTime || 0}min</span>
                    </div>
                    <div class="meta-item">
                        <i class="fas fa-users"></i>
                        <span>Serves: ${recipe.servings || 'N/A'}</span>
                    </div>
                    <div class="meta-item">
                        <i class="fas fa-chart-line"></i>
                        <span class="difficulty ${recipe.difficulty || 'medium'}">
                            ${recipe.difficulty || 'Unknown'}
                        </span>
                    </div>
                </div>
                
                ${recipe.allergens && recipe.allergens.length > 0 ? `
                    <div class="recipe-allergens">
                        <div class="allergens-label">Allergens:</div>
                        <div class="allergens-list">
                            ${recipe.allergens.map(allergen => 
                                `<span class="allergen-tag">${this.escapeHtml(allergen)}</span>`
                            ).join('')}
                        </div>
                    </div>
                ` : ''}
                
                ${recipe.instructions && recipe.instructions.length > 0 ? `
                    <div class="recipe-instructions">
                        <div class="instructions-label">Instructions:</div>
                        <ol class="instructions-list">
                            ${recipe.instructions.map(instruction => 
                                `<li>${this.escapeHtml(instruction)}</li>`
                            ).join('')}
                        </ol>
                    </div>
                ` : ''}
            </div>
        `;
    }

    escapeHtml(unsafe) {
        if (typeof unsafe !== 'string') return unsafe;
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    showLoading() {
        document.getElementById('loading').classList.remove('hidden');
    }

    hideLoading() {
        document.getElementById('loading').classList.add('hidden');
    }

    showError(message) {
        const errorElement = document.getElementById('errorDisplay');
        errorElement.textContent = message;
        errorElement.classList.remove('hidden');
    }

    hideError() {
        document.getElementById('errorDisplay').classList.add('hidden');
    }

    searchRecipes() {
        this.loadRecipes();
    }

    clearFilters() {
        // Clear all form inputs
        document.getElementById('difficulty').value = '';
        document.getElementById('maxPrepTime').value = '';
        document.getElementById('maxCookTime').value = '';
        document.getElementById('minServings').value = '';
        document.getElementById('sortBy').value = 'prepTime';
        document.getElementById('search').value = '';
        
        // Clear multiple select
        const excludeAllergensSelect = document.getElementById('excludeAllergens');
        Array.from(excludeAllergensSelect.options).forEach(option => {
            option.selected = false;
        });
        
        // Reload recipes without filters
        this.loadRecipes();
    }
}

// Global functions for HTML onclick handlers
function searchRecipes() {
    app.searchRecipes();
}

function clearFilters() {
    app.clearFilters();
}

// Initialize the app when the page loads
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new RecipeApp();
});