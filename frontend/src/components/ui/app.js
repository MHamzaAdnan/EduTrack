"use client"

import { useState, useEffect } from "react"
import axios from "axios"
import Auth from "./components/Auth"
import "./App.css"

function App() {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [data, setData] = useState(null)
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    // Check if user is already logged in
    const storedToken = localStorage.getItem("token")
    const storedUser = localStorage.getItem("user")

    if (storedToken && storedUser) {
      setToken(storedToken)
      setUser(JSON.parse(storedUser))
      // Set default authorization header
      axios.defaults.headers.common["Authorization"] = `Bearer ${storedToken}`
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    if (user && token) {
      fetchData()
      fetchUsers()
    }
  }, [user, token])

  const handleAuthSuccess = (userData, userToken) => {
    console.log("Auth success:", userData)
    setUser(userData)
    setToken(userToken)
    // Set default authorization header
    axios.defaults.headers.common["Authorization"] = `Bearer ${userToken}`
  }

  const handleLogout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("user")
    setUser(null)
    setToken(null)
    delete axios.defaults.headers.common["Authorization"]
  }

  const fetchData = async () => {
    try {
      const response = await axios.get("/api/data")
      setData(response.data)
    } catch (err) {
      setError("Failed to fetch data")
      console.error("Error fetching data:", err)
    }
  }

  const fetchUsers = async () => {
    try {
      const response = await axios.get("/api/users")
      setUsers(response.data)
    } catch (err) {
      setError("Failed to fetch users")
      console.error("Error fetching users:", err)
    }
  }

  if (loading) return <div className="loading">Loading...</div>

  // Show auth form if user is not logged in
  if (!user) {
    return <Auth onAuthSuccess={handleAuthSuccess} />
  }

  return (
    <div className="App">
      <header className="App-header">
        <div className="header-content">
          <div>
            <h1>{data?.title || "MERN JSON Website"}</h1>
            <p>{data?.description}</p>
          </div>
          <div className="user-info">
            <span>Welcome, {user.name}!</span>
            <button onClick={handleLogout} className="logout-button">
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="App-main">
        {error && <div className="error-banner">{error}</div>}

        <section className="content-section">
          <h2>Dashboard</h2>
          <p>You are successfully logged in!</p>
          {data && <pre>{JSON.stringify(data, null, 2)}</pre>}
        </section>

        <section className="users-section">
          <h2>Registered Users ({users.length})</h2>
          <div className="users-grid">
            {users.map((userData) => (
              <div key={userData.id} className="user-card">
                <h3>{userData.name}</h3>
                <p>{userData.email}</p>
                <span className="user-role">{userData.role}</span>
                <small className="user-date">Joined: {new Date(userData.createdAt).toLocaleDateString()}</small>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="App-footer">
        <p>&copy; 2024 MERN JSON Application</p>
      </footer>
    </div>
  )
}

export default App
