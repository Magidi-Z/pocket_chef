const express = require("express");
const app = express();
const path = require("path");
const { Pool } = require("pg");

const port = process.env.PORT || 3000;

app.use(express.urlencoded({ extended: true }))  // handles form submissions
//app.use(express.json())                          // handles JSON payloads
const pool = new Pool({
  user: "postgres",       // TODO change according to our DB
  host: "localhost",
  database: "myapp",
  password: "password",
  port: 5432,
});

app.use(express.static("Front-end/views"))

//app.set("view engine", "ejs")

app.get('/', (req, res) =>{
    res.sendFile(path.join(__dirname, "Front-end/views" ,"sign-up.html"))
})

app.post("/submit-details", async (req, res) => {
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

module.exports = app;











