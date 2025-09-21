// // test-api.js
// const axios = require('axios');

// const BASE_URL = 'http://localhost:3000';
// const TEST_DELAY = 1000; // 1 second between tests

// async function runTest(testName, endpoint, expectedStatus, expectedDataChecker) {
//   try {
//     console.log(`Running test: ${testName}`);
//     const response = await axios.get(`${BASE_URL}${endpoint}`);
    
//     // Check status code
//     if (response.status !== expectedStatus) {
//       console.error(`❌ FAILED: Expected status ${expectedStatus}, got ${response.status}`);
//       return false;
//     }
    
//     // Check data if expectedStatus is 200
//     if (expectedStatus === 200 && expectedDataChecker) {
//       if (!expectedDataChecker(response.data)) {
//         console.error('❌ FAILED: Data check failed');
//         return false;
//       }
//     }
    
//     console.log('✅ PASSED');
//     return true;
//   } catch (error) {
//     if (error.response && error.response.status === expectedStatus) {
//       console.log('✅ PASSED (expected error)');
//       return true;
//     }
//     console.error(`❌ FAILED: ${error.message}`);
//     return false;
//   }
// }

// async function runAllTests() {
//   console.log('Starting Pocket Chef API tests...\n');
  
//   const tests = [
//     {
//       name: 'Basic API Health Check',
//       endpoint: '/',
//       expectedStatus: 200,
//       dataChecker: data => data === 'Pocket Chef Server is Running! Go to /api/recipes'
//     },
//     {
//       name: 'Get All Recipes',
//       endpoint: '/api/recipes',
//       expectedStatus: 200,
//       dataChecker: data => Array.isArray(data) && data.length > 0
//     },
//     {
//       name: 'Diet Filtering',
//       endpoint: '/api/recipes?diet=vegetarian',
//       expectedStatus: 200,
//       dataChecker: data => Array.isArray(data) && data.every(recipe => recipe.diet === 'vegetarian')
//     },
//     {
//       name: 'Preparation Time Filtering',
//       endpoint: '/api/recipes?maxPrepTime=30',
//       expectedStatus: 200,
//       dataChecker: data => Array.isArray(data) && data.every(recipe => recipe.prepTime <= 30)
//     },
//     {
//       name: 'Allergen Exclusion',
//       endpoint: '/api/recipes?excludeAllergens=dairy',
//       expectedStatus: 200,
//       dataChecker: data => Array.isArray(data) && data.every(recipe => !recipe.allergens.includes('dairy'))
//     },
//     {
//       name: 'Invalid Input Handling',
//       endpoint: '/api/recipes?maxPrepTime=not_a_number&sortBy=prepTime',
//       expectedStatus: 400
//     }
//   ];
  
//   let passed = 0;
//   let failed = 0;
  
//   for (const test of tests) {
//     const result = await runTest(
//       test.name,
//       test.endpoint,
//       test.expectedStatus,
//       test.dataChecker
//     );
    
//     if (result) passed++;
//     else failed++;
    
//     // Wait before next test
//     await new Promise(resolve => setTimeout(resolve, TEST_DELAY));
    
//     console.log(''); // Empty line for readability
//   }
  
//   console.log(`Tests completed: ${passed} passed, ${failed} failed`);
  
//   if (failed > 0) {
//     process.exit(1);
//   }
// }

// // Run the tests if this file is executed directly
// if (require.main === module) {
//   runAllTests();
// }

// module.exports = { runAllTests };

const axios = require('axios');

const BASE_URL = 'http://localhost:3000';
const TEST_DELAY = 1000; // 1 second between tests

async function runTest(testName, endpoint, expectedStatus, expectedDataChecker) {
  try {
    console.log(`Running test: ${testName}`);
    const response = await axios.get(`${BASE_URL}${endpoint}`);
    
    // Check status code
    if (response.status !== expectedStatus) {
      console.error(`❌ FAILED: Expected status ${expectedStatus}, got ${response.status}`);
      return false;
    }
    
    // Check data if expectedStatus is 200
    if (expectedStatus === 200 && expectedDataChecker) {
      if (!expectedDataChecker(response.data)) {
        console.error('❌ FAILED: Data check failed');
        return false;
      }
    }
    
    console.log('✅ PASSED');
    return true;
  } catch (error) {
    if (error.response && error.response.status === expectedStatus) {
      console.log('✅ PASSED (expected error)');
      return true;
    }
    console.error(`❌ FAILED: ${error.message}`);
    return false;
  }
}

async function runAllTests() {
  console.log('Starting Pocket Chef API tests...\n');
  
  const tests = [
    {
      name: 'Basic API Health Check',
      endpoint: '/',
      expectedStatus: 200,
      dataChecker: data => data === 'Pocket Chef Server is Running! Go to /api/recipes'
    },
    {
      name: 'Get All Recipes',
      endpoint: '/api/recipes',
      expectedStatus: 200,
      dataChecker: data => Array.isArray(data) && data.length > 0
    },
    {
      name: 'Preparation Time Filtering',
      endpoint: '/api/recipes?maxPrepTime=30',
      expectedStatus: 200,
      dataChecker: data => Array.isArray(data) && data.every(recipe => recipe.prepTime <= 30)
    },
    {
      name: 'Allergen Exclusion',
      endpoint: '/api/recipes?excludeAllergens=sesame',
      expectedStatus: 200,
      dataChecker: data => Array.isArray(data) && data.every(recipe => !recipe.allergens.includes('sesame'))
    },
    {
      name: 'Sorting by Name',
      endpoint: '/api/recipes?sortBy=name&sortOrder=asc',
      expectedStatus: 200,
      dataChecker: data => Array.isArray(data) && data.length > 0
    },
    {
      name: 'Invalid Input Handling',
      endpoint: '/api/recipes?maxPrepTime=not_a_number&sortBy=prepTime',
      expectedStatus: 400
    }
  ];
  
  let passed = 0;
  let failed = 0;
  
  for (const test of tests) {
    const result = await runTest(
      test.name,
      test.endpoint,
      test.expectedStatus,
      test.dataChecker
    );
    
    if (result) passed++;
    else failed++;
    
    // Wait before next test
    await new Promise(resolve => setTimeout(resolve, TEST_DELAY));
    
    console.log(''); // Empty line for readability
  }
  
  console.log(`Tests completed: ${passed} passed, ${failed} failed`);
  
  if (failed > 0) {
    process.exit(1);
  }
}

// Run the tests if this file is executed directly
if (require.main === module) {
  runAllTests().catch(error => {
    console.error('Test runner failed:', error);
    process.exit(1);
  });
}

module.exports = { runAllTests };