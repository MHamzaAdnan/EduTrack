const express = require("express")
const cors = require("cors")
const path = require("path")
const fs = require("fs").promises
const bcrypt = require("bcrypt")
const jwt = require("jsonwebtoken")
require("dotenv").config()

const app = express()
const PORT = process.env.PORT || 5000
const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-change-this"

// Middleware
app.use(cors())
app.use(express.json())

// Fix CSP headers for fonts and resources
app.use((req, res, next) => {
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; " +
      "font-src 'self' https://fonts.gstatic.com https://fonts.googleapis.com; " +
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
      "img-src 'self' data: https: blob:; " +
      "connect-src 'self' http://localhost:3000 http://localhost:5000;",
  )
  next()
})

// Helper function to read JSON files
const readJsonFile = async (filename) => {
  try {
    const filePath = path.join(__dirname, "data", filename)
    const data = await fs.readFile(filePath, "utf8")
    return JSON.parse(data)
  } catch (error) {
    console.error(`Error reading ${filename}:`, error)
    // Return empty array for users.json, null for others
    return filename === "users.json" ? [] : null
  }
}

// Helper function to write JSON files
const writeJsonFile = async (filename, data) => {
  try {
    const filePath = path.join(__dirname, "data", filename)
    // Ensure data directory exists
    await fs.mkdir(path.join(__dirname, "data"), { recursive: true })
    await fs.writeFile(filePath, JSON.stringify(data, null, 2))
    return true
  } catch (error) {
    console.error(`Error writing ${filename}:`, error)
    return false
  }
}

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"]
  const token = authHeader && authHeader.split(" ")[1]

  if (!token) {
    return res.status(401).json({ error: "Access token required" })
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: "Invalid or expired token" })
    }
    req.user = user
    next()
  })
}

// ========== AUTHENTICATION ROUTES ==========
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email, and password are required" })
    }

    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters long" })
    }

    // Check if user already exists
    const users = await readJsonFile("users.json")
    const existingUser = users.find((user) => user.email === email)

    if (existingUser) {
      return res.status(400).json({ error: "User with this email already exists" })
    }

    // Hash password
    const saltRounds = 10
    const hashedPassword = await bcrypt.hash(password, saltRounds)

    // Create new user
    const newUser = {
      id: Date.now(),
      name,
      email,
      password: hashedPassword,
      role: "user",
      createdAt: new Date().toISOString(),
    }

    users.push(newUser)
    const success = await writeJsonFile("users.json", users)

    if (success) {
      // Generate JWT token
      const token = jwt.sign({ id: newUser.id, email: newUser.email }, JWT_SECRET, { expiresIn: "24h" })

      // Don't send password in response
      const { password: _, ...userResponse } = newUser

      res.status(201).json({
        message: "User registered successfully",
        user: userResponse,
        token,
      })
    } else {
      res.status(500).json({ error: "Failed to save user" })
    }
  } catch (error) {
    console.error("Registration error:", error)
    res.status(500).json({ error: "Internal server error" })
  }
})

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body

    // Validation
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" })
    }

    // Find user
    const users = await readJsonFile("users.json")
    const user = users.find((u) => u.email === email)

    if (!user) {
      return res.status(400).json({ error: "Invalid email or password" })
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password)

    if (!isValidPassword) {
      return res.status(400).json({ error: "Invalid email or password" })
    }

    // Generate JWT token
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: "24h" })

    // Don't send password in response
    const { password: _, ...userResponse } = user

    res.json({
      message: "Login successful",
      user: userResponse,
      token,
    })
  } catch (error) {
    console.error("Login error:", error)
    res.status(500).json({ error: "Internal server error" })
  }
})

app.get("/api/auth/me", authenticateToken, async (req, res) => {
  try {
    const users = await readJsonFile("users.json")
    const user = users.find((u) => u.id === req.user.id)

    if (!user) {
      return res.status(404).json({ error: "User not found" })
    }

    // Don't send password in response
    const { password: _, ...userResponse } = user
    res.json(userResponse)
  } catch (error) {
    console.error("Get user error:", error)
    res.status(500).json({ error: "Internal server error" })
  }
})

// ========== YOUR EXISTING API ROUTES ==========
app.get("/api/data", async (req, res) => {
  const data = await readJsonFile("data.json")
  if (data) {
    res.json(data)
  } else {
    res.status(500).json({ error: "Failed to read data" })
  }
})

app.post("/api/data", async (req, res) => {
  const newData = req.body
  const success = await writeJsonFile("data.json", newData)
  if (success) {
    res.json({ message: "Data saved successfully", data: newData })
  } else {
    res.status(500).json({ error: "Failed to save data" })
  }
})

// Updated users route with optional authentication
app.get("/api/users", async (req, res) => {
  const users = await readJsonFile("users.json")
  if (users) {
    // Remove passwords from response for security
    const usersWithoutPasswords = users.map(({ password, ...user }) => user)
    res.json(usersWithoutPasswords)
  } else {
    res.status(500).json({ error: "Failed to read users" })
  }
})

app.post("/api/users", async (req, res) => {
  const users = (await readJsonFile("users.json")) || []
  const newUser = {
    id: Date.now(),
    ...req.body,
    createdAt: new Date().toISOString(),
  }
  users.push(newUser)

  const success = await writeJsonFile("users.json", users)
  if (success) {
    res.json({ message: "User added successfully", user: newUser })
  } else {
    res.status(500).json({ error: "Failed to save user" })
  }
})

// Serve static files from React build
if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "../client/build")))

  app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "../client/build/index.html"))
  })
}

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
  console.log(`Available routes:`)
  console.log(`- POST /api/auth/register`)
  console.log(`- POST /api/auth/login`)
  console.log(`- GET  /api/auth/me`)
  console.log(`- GET  /api/data`)
  console.log(`- POST /api/data`)
  console.log(`- GET  /api/users`)
  console.log(`- POST /api/users`)
})
