const express = require("express");
const app = express();
const path = require("path");
const fs = require("fs")
const { Pool } = require("pg");

const port = process.env.PORT || 3000;

app.use(express.urlencoded({ extended: true }))  // handles form submissions
//app.use(express.json())                          // handles JSON payloads
const pool = new Pool({
  user: "postgres",       // TODO change according to our DB, this is only for quick testing purposes Passwords to be salted
  host: "localhost",
  database: "myapp",
  password: "password",
  port: 5432,
});

//Views are made assessable in this section

app.use(express.static("Front-end/views"))
const recipeFilePath = path.join(__dirname, "Database", "recipes.txt");

//app.set("view engine", "ejs")

app.get('/', (req, res) =>{
    res.sendFile(path.join(__dirname, "Front-end/views" ,"main.html"))
})

app.get('/login', (req, res) =>{
    res.sendFile(path.join(__dirname, "Front-end/views" ,"login.html"))
})

app.get('/sign_up', (req, res) =>{
    res.sendFile(path.join(__dirname, "Front-end/views" ,"sign-up.html"))
})

app.get("/recipe-names", (req, res) => {
  fs.readFile(recipeFilePath, "utf8", (err, data) => {
    if (err) {
      console.error(err);
      return res.status(500).send("Error reading file");
    }

    const lines = data.split("\n");
    const recipeNames = [];

    

    for (let line of lines) {   //Logic to handle the recipe items from recipes.txt
      if (!line.trim()) continue;            // skip empty lines
      const parts = line.split("|");
      if (parts.length >= 8) {              // only lines with >=8 fields are recipe titles
        recipeNames.push(parts[0]);         // first field = recipe name
      }
      if (recipeNames.length === 8) break;  // stop after 8 recipes
    }
    //console.log(recipeNames)

    res.json({ names: recipeNames });
  });
});


app.post("/submit-details", async (req, res) => {  //Under no circumstances must a post be sent to submit-details not coming from, registration page. Defensive programming will need to be added potentially
  const { name, username, email, password, choice } = req.body;

  try {
    await pool.query(
      "INSERT INTO users (name, username, email, password, choice) VALUES ($1, $2, $3, $4, $5)",
      [name, username, email, password, choice]
    );
    res.send("User saved successfully!");
  } catch (err) {
    console.error(err);
    res.status(500).send("Error saving user.");
  }
});

app.listen(port, () => {
  console.log(" Server is running. Listening on " + port); 
});

module.exports = app; //Enables the unit test to work











