#!/usr/bin/env node

/**
 * Pocket Chef Setup Script
 * This script helps you set up your Supabase authentication system
 */

const fs = require('fs');
const path = require('path');

console.log('🚀 Pocket Chef Authentication Setup\n');

// Check if .env file exists
const envPath = path.join(__dirname, '.env');
if (!fs.existsSync(envPath)) {
    console.log('📝 Creating .env file...');
    
    const envContent = `SUPABASE_URL="https://lwbkawzduezxdccnflil.supabase.co"
SUPABASE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx3Ymthd3pkdWV6eGRjY25mbGlsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDA0ODgwODksImV4cCI6MjA1NjA2NDA4OX0.hfu_iB39H6cp_hkhh_6uc9xxkcIoFKtN-OiBaWHWTQk"`;

    try {
        fs.writeFileSync(envPath, envContent);
        console.log('✅ .env file created successfully!');
    } catch (error) {
        console.error('❌ Error creating .env file:', error.message);
        console.log('\n📋 Please create .env file manually with:');
        console.log(envContent);
    }
} else {
    console.log('✅ .env file already exists');
}

console.log('\n📦 Installing dependencies...');
console.log('Run: npm install');

console.log('\n🎯 Next Steps:');
console.log('1. Run: npm install');
console.log('2. Run: npm start');
console.log('3. Visit: http://localhost:3000');
console.log('4. Test signup and login functionality');

console.log('\n🔐 Authentication Flow:');
console.log('• Signup → Email verification required');
console.log('• Login → Only works with verified email');
console.log('• Dashboard → Protected page with user email');
console.log('• Logout → Clears session and redirects to login');

console.log('\n📧 Email Verification:');
console.log('• Check your Supabase dashboard for email settings');
console.log('• Users must verify email before they can login');
console.log('• Verification emails are sent automatically');

console.log('\n🛠️ Supabase Configuration:');
console.log('• Project URL: https://lwbkawzduezxdccnflil.supabase.co');
console.log('• Authentication is enabled by default');
console.log('• Email verification is required');

console.log('\n✨ Your authentication system is ready!');
