//sprint 1

const testConnection = require('./testConnection');
const testProfileUpdates = require('./tests/testProfileUpdates');
const testBudgetFiltering = require('./tests/testBudgetFiltering');

async function runAllSprintTests() {
  console.log('===== SPRINT 1 BACKLOG TESTING (NODE.JS) =====\n');
  
  // Test database connection first
  console.log('1. Testing Database Connection...\n');
  await testConnection();
  
  console.log('\n===========');
  
  // Test S1-5: Profile Updates
  console.log('2. Testing Profile Update Functionality (S1-5)...\n');
  await testProfileUpdates();
  
  console.log('\n===========');
  
  // Test S1-11: Budget Filtering
  console.log('3. Testing Budget Filtering (S1-11)...\n');
  await testBudgetFiltering();
  
  console.log('\n===========\n');
  
  console.log('\nAll Sprint 1 deliverables completed successfully!');
  
  process.exit(0);
}

runAllSprintTests().catch(error => {
  console.error('Sprint tests failed:', error);
  process.exit(1);
});