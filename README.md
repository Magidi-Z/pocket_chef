# Pocket Chef - Supabase Authentication System

A secure authentication system built with Node.js, Express, and Supabase, featuring email verification and protected routes.

## 🚀 Features

- **Secure Signup**: User registration with email verification
- **Email Verification**: Required before users can login
- **Protected Dashboard**: Authenticated users only
- **Session Management**: HTTP-only cookies for security
- **Error Handling**: User-friendly error messages
- **Responsive Design**: Beautiful UI with Bootstrap

## 📁 Project Structure

```
first-app/
├── public/
│   ├── index.html          # Login/Signup page
│   ├── dashboard.html       # Protected dashboard
│   ├── signup_success.html # Email verification message
│   └── error.html          # Error display page
├── server.js               # Express server with auth routes
├── package.json            # Dependencies
├── .env                    # Supabase credentials
└── setup.js               # Setup script
```

## 🔐 Authentication Flow

1. **Signup**: User creates account → Email verification sent
2. **Verification**: User clicks email link → Account activated
3. **Login**: User enters credentials → Access granted (verified users only)
4. **Dashboard**: Protected page with user email display
5. **Logout**: Session cleared → Redirected to login

## 🛠️ Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
The `.env` file contains your Supabase credentials:
```env
SUPABASE_URL="https://lwbkawzduezxdccnflil.supabase.co"
SUPABASE_KEY="your-supabase-anon-key"
```

### 3. Start the Server
```bash
npm start
```

### 4. Test the Application
Visit `http://localhost:3000` and test:
- User signup
- Email verification (check Supabase dashboard)
- User login (only works after verification)
- Dashboard access
- Logout functionality

## 🔧 Supabase Configuration

### Authentication Settings
- **Email verification**: Required
- **Password requirements**: Default Supabase settings
- **Session management**: HTTP-only cookies

### Email Templates
Configure in Supabase Dashboard → Authentication → Email Templates:
- **Confirm signup**: Customize verification email
- **Reset password**: Password reset functionality

## 📱 Pages Overview

### Login Page (`/`)
- Clean, modern design
- Login and signup forms
- Guest recipe search (optional)
- Responsive Bootstrap layout

### Signup Success (`/signup_success.html`)
- Confirmation message
- Email verification instructions
- Back to login button

### Error Page (`/error.html`)
- Displays authentication errors
- Helpful troubleshooting tips
- Navigation back to login

### Dashboard (`/dashboard`)
- Protected route (authentication required)
- Personalized welcome message
- User email display
- Logout functionality

## 🔒 Security Features

- **HTTP-only cookies**: Prevents XSS attacks
- **Email verification**: Ensures valid email addresses
- **Session validation**: Server-side token verification
- **Secure redirects**: Prevents open redirects
- **Error handling**: No sensitive data exposure

## 🎨 UI/UX Features

- **Responsive design**: Works on all devices
- **Modern styling**: Gradient backgrounds, shadows
- **User feedback**: Success/error messages
- **Smooth transitions**: Hover effects and animations
- **Accessibility**: Proper form labels and ARIA attributes

## 🚨 Troubleshooting

### Common Issues

1. **"Email not verified" error**
   - Check Supabase email settings
   - Verify email templates are configured
   - Check spam folder

2. **Login not working**
   - Ensure email is verified
   - Check Supabase project status
   - Verify credentials in `.env`

3. **Server won't start**
   - Check if port 3000 is available
   - Verify all dependencies installed
   - Check `.env` file exists

### Debug Mode
Enable debug logging by adding to `server.js`:
```javascript
console.log('Supabase URL:', process.env.SUPABASE_URL);
console.log('Supabase Key:', process.env.SUPABASE_KEY ? 'Set' : 'Missing');
```

## 🔄 Development

### Adding New Features
1. Update `server.js` with new routes
2. Add corresponding HTML pages in `public/`
3. Update authentication middleware as needed

### Customizing Styling
- Modify CSS in HTML files
- Update Bootstrap classes
- Add custom styles in `<style>` tags

## 📞 Support

For issues with:
- **Supabase**: Check [Supabase Documentation](https://supabase.com/docs)
- **Authentication**: Review Supabase Auth settings
- **Email**: Verify SMTP configuration in Supabase

## 🎯 Next Steps

Potential enhancements:
- Password reset functionality
- User profile management
- Social login (Google, GitHub)
- Two-factor authentication
- Admin dashboard
- User roles and permissions

---

**Built with ❤️ using Node.js, Express, and Supabase**
