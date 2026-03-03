const express = require("express");
const path = require("path");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const User = require("./model/user.model.js");

const app = express();

// ===== MongoDB Connection =====
mongoose.connect("mongodb://127.0.0.1:27017/user_database")
  .then(() => console.log("DB Connected"))
  .catch(err => console.log(err));

// ===== Middleware =====
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static("public"));

// ===== Session Middleware =====
app.use(session({
  secret: "secretkey",
  resave: false,
  saveUninitialized: false
}));

// ===== View Engine =====
app.set("view engine", "ejs");

// ===== Routes =====
app.get("/", (req, res) => {
  if (!req.session.userId) {
    return res.redirect("/login");
  }

  res.send("<h1>Home Page (After Login)</h1>");
});



app.get("/login", (req, res) => {
  res.render("login");
});

app.get("/register", (req, res) => {
  res.render("register");
});


// *******************jeson fronm data only********************
// // ===== Register POST =====
// app.post("/register", async (req, res) => {
//   try {
//     const { username, useremail, userpassword } = req.body;

//     // check existing user
//     const existingUser = await User.findOne({ useremail });
//     if (existingUser) {
//       return res.status(400).json({
//         success: false,
//         message: "User already exists"
//       });
//     }

//     // hash password
//     const hashedPassword = await bcrypt.hash(userpassword, 10);

//     // save user
//     const newUser = new User({
//       username,
//       useremail,
//       userpassword: hashedPassword
//     });

//     await newUser.save();

//     // JSON RESPONSE
//     res.status(201).json({
//       success: true,
//       message: "User registered successfully",
//       data: {
//         id: newUser._id,
//         username: newUser.username,
//         useremail: newUser.useremail,
//         userpassword: newUser.userpassword, // hashed password only
//         createdAt: newUser.createdAt
//       }
//     });

//   } catch (err) {
//     console.log(err);
//     res.status(500).json({
//       success: false,
//       message: "Server error"
//     });
//   }
// });

// ******************* store data in mogooshDb********************

app.post("/register", async (req, res) => {
  try {
    const { username, useremail, userpassword } = req.body;

    // Optional: Check if user already exists
    const existingUser = await User.findOne({ useremail });
    if (existingUser) {
      return res.render("register", { error: "User already exists" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(userpassword, 10);

    // Save user to database
    await User.create({
      username,
      useremail,
      userpassword: hashedPassword
    });

    // Redirect to login page
    res.redirect("/login");

  } catch (err) {
    console.log(err);
    res.render("register", { error: "Server error, please try again" });
  }
});

// *****************Login wrok *************************
app.post("/login", async (req, res) => {
  try {
    const { useremail, userpassword } = req.body;

    // Find user by email
    const user = await User.findOne({ useremail });
    if (!user) {
      return res.render("login", { error: "User not found" });
    }

    // Compare password
    const isMatch = await bcrypt.compare(userpassword, user.userpassword);
    if (!isMatch) {
      return res.render("login", { error: "Incorrect password" });
    }

    // Save session
    req.session.userId = user._id;

    // Redirect to dashboard/home
    res.redirect("/home");

  } catch (err) {
    console.log(err);
    res.render("login", { error: "Server error" });
  }
});

app.get("/home", async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.redirect("/login");
    }

    const user = await User.findById(req.session.userId).select("-userpassword");

    res.render("home", { user });

  } catch (err) {
    console.log(err);
    res.redirect("/login");
  }
});

// **************** logout *****************************
app.post("/logout", (req, res) => {
  req.session.destroy(err => {
    if (err) {
      console.log(err);
      return res.redirect("/home");
    }

    res.clearCookie("connect.sid"); // optional but recommended
    res.redirect("/login");
  });
});

// ===== Server =====
app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});
