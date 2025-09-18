const express = require("express");
const dotenv = require("dotenv");
const { createClient } = require("@supabase/supabase-js");
const bodyParser = require("body-parser");
const cookieParser = require("cookie-parser");
const path = require("path");
const fs = require("fs");

dotenv.config();
const app = express();
const PORT = 3000;

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

app.use(bodyParser.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static("public")); 

// Serve signup page as main page
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "simple-signup.html"));
});

// Serve login page
app.get("/login", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "simple-login.html"));
});

// Handle user signup
app.post("/signup", async (req, res) => {
  const { email, password } = req.body;
  
  // Basic validation
  if (!email || !password) {
    return res.redirect(`/error.html?msg=${encodeURIComponent("Please provide both email and password")}`);
  }
  
  // Email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.redirect(`/error.html?msg=${encodeURIComponent("Please enter a valid email address (e.g., user@example.com)")}`);
  }
  
  // Password validation
  if (password.length < 8) {
    return res.redirect(`/error.html?msg=${encodeURIComponent("Password must be at least 8 characters long")}`);
  }
  
  if (!/[A-Z]/.test(password)) {
    return res.redirect(`/error.html?msg=${encodeURIComponent("Password must contain at least one uppercase letter")}`);
  }
  
  if (!/[a-z]/.test(password)) {
    return res.redirect(`/error.html?msg=${encodeURIComponent("Password must contain at least one lowercase letter")}`);
  }
  
  if (!/[0-9]/.test(password)) {
    return res.redirect(`/error.html?msg=${encodeURIComponent("Password must contain at least one number")}`);
  }
  
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    return res.redirect(`/error.html?msg=${encodeURIComponent("Password must contain at least one special character (!@#$%^&* etc.)")}`);
  }
  
  const { user, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    let errorMessage = error.message;
    
    // Map Supabase errors to user-friendly messages
    if (error.message.includes("User already registered")) {
      errorMessage = "An account with this email already exists. Please try logging in instead.";
    } else if (error.message.includes("Invalid email")) {
      errorMessage = "Please enter a valid email address (e.g., user@example.com)";
    } else if (error.message.includes("Password should be at least")) {
      errorMessage = "Password must be at least 8 characters long";
    } else if (error.message.includes("Anonymous sign-ins are disabled")) {
      errorMessage = "Please use email and password to create an account";
    } else if (error.message.includes("Signup is disabled")) {
      errorMessage = "Account creation is currently disabled. Please contact support.";
    } else if (error.message.includes("Email rate limit exceeded")) {
      errorMessage = "Too many signup attempts. Please wait a few minutes before trying again.";
    }
    
    return res.redirect(`/error.html?msg=${encodeURIComponent(errorMessage)}`);
  }
  
  res.redirect("/signup_success.html");
});

// Handle user login
app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  
  // Basic validation
  if (!email || !password) {
    return res.redirect(`/error.html?msg=${encodeURIComponent("Please provide both email and password")}`);
  }
  
  // Email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.redirect(`/error.html?msg=${encodeURIComponent("Please enter a valid email address (e.g., user@example.com)")}`);
  }
  
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    let errorMessage = error.message;
    
    // Map Supabase errors to user-friendly messages
    if (error.message.includes("Invalid login credentials")) {
      errorMessage = "Invalid email or password. Please check your credentials and try again.";
    } else if (error.message.includes("Email not confirmed")) {
      errorMessage = "Please check your email and click the verification link before logging in.";
    } else if (error.message.includes("Too many requests")) {
      errorMessage = "Too many login attempts. Please wait a few minutes before trying again.";
    } else if (error.message.includes("User not found")) {
      errorMessage = "No account found with this email. Please sign up first.";
    } else if (error.message.includes("Invalid email")) {
      errorMessage = "Please enter a valid email address (e.g., user@example.com)";
    } else if (error.message.includes("Anonymous sign-ins are disabled")) {
      errorMessage = "Please use email and password to log in";
    }
    
    return res.redirect(`/error.html?msg=${encodeURIComponent(errorMessage)}`);
  }

  res.cookie("access_token", data.session.access_token, { httpOnly: true });
  res.redirect("/dashboard");
});

// Protected dashboard route
app.get("/dashboard", async (req, res) => {
  const token = req.cookies.access_token;
  if (!token) return res.redirect("/");

  const { data, error } = await supabase.auth.getUser(token);
  if (error) return res.redirect("/");

  const filePath = path.join(__dirname, "public", "dashboard.html");

  fs.readFile(filePath, "utf8", (err, html) => {
    if (err) {
      console.error("Error: dashboard.html could not be loaded!", err);
      return res.status(500).send("Server error: dashboard.html not found.");
    }

    const modifiedHtml = html.replace("{{userEmail}}", data.user.email);
    res.send(modifiedHtml);
  });
});

// Logout route
app.get("/logout", (req, res) => {
  res.clearCookie("access_token");
  res.redirect("/");
});

app.listen(PORT, () => console.log(`Pocket Chef server running on http://localhost:${PORT}`));
