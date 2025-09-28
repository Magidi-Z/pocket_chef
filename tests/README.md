# Test Suite Documentation

This directory contains comprehensive unit and integration tests for the Shopping List Generator application.

## Test Structure

```
tests/
├── unit/                    # Unit tests for individual components
│   ├── api.test.js         # API endpoint tests
│   ├── shoppingListLogic.test.js  # Business logic tests
│   └── frontendLogic.test.js      # Frontend JavaScript tests
├── integration/            # Integration tests
│   └── supabaseIntegration.test.js # Database integration tests
├── fixtures/               # Test data and mocks
│   └── recipes.js         # Sample recipe and ingredient data
├── setup.js               # Jest configuration and setup
└── README.md              # This documentation
```

## Running Tests

### All Tests
```bash
npm test
```

### Specific Test Types
```bash
npm run test:unit          # Run only unit tests
npm run test:integration   # Run only integration tests
```

### Development Mode
```bash
npm run test:watch         # Run tests in watch mode
npm run test:coverage      # Generate coverage report
```

## Test Categories

### 1. Unit Tests (`tests/unit/`)

#### API Tests (`api.test.js`)
- Tests all HTTP endpoints
- Validates request/response formats
- Tests error handling
- Mocks external dependencies

#### Business Logic Tests (`shoppingListLogic.test.js`)
- Recipe cost calculation
- Ingredient price lookup
- Shopping list item creation
- Recipe validation logic

#### Frontend Logic Tests (`frontendLogic.test.js`)
- Recipe selection handling
- Shopping list generation
- Allergy management
- Budget filtering
- Data validation

### 2. Integration Tests (`tests/integration/`)

#### Supabase Integration Tests (`supabaseIntegration.test.js`)
- Database connection testing
- CRUD operations validation
- Error handling scenarios
- Authentication testing

## Test Data

The `fixtures/recipes.js` file contains mock data for testing:
- Sample recipes with realistic data
- Ingredient information
- Recipe-ingredient mappings
- Price information

## Mocking Strategy

### Supabase Mocking
- All Supabase operations are mocked
- Tests focus on business logic, not database specifics
- Error scenarios are simulated for robust testing

### API Mocking
- External API calls are mocked
- Tests validate request/response handling
- Network errors are simulated

## Coverage Goals

- **Unit Tests**: 90%+ coverage of business logic
- **Integration Tests**: 80%+ coverage of API endpoints
- **Frontend Tests**: 70%+ coverage of JavaScript functions

## Best Practices

1. **Isolation**: Each test is independent
2. **Mocking**: External dependencies are mocked
3. **Data**: Use fixtures for consistent test data
4. **Assertions**: Clear, specific assertions
5. **Error Testing**: Test both success and failure scenarios

## Continuous Integration

Tests are designed to run in CI/CD environments:
- No external dependencies
- Deterministic results
- Fast execution
- Clear failure reporting

## Adding New Tests

1. Create test files in appropriate directories
2. Use existing fixtures or create new ones
3. Follow naming convention: `*.test.js` or `*.spec.js`
4. Mock external dependencies
5. Include both positive and negative test cases
6. Update this documentation if needed
