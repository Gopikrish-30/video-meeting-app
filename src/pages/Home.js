"use client"

import { useState } from "react"
import { useNavigate } from "react-router-dom"

const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:5000"

function Home() {
  const [roomCode, setRoomCode] = useState("")
  const [userName, setUserName] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const navigate = useNavigate()

  const createRoom = async () => {
    if (!userName.trim()) {
      setError("Please enter your name")
      return
    }

    setLoading(true)
    setError("")

    try {
      const response = await fetch(`${API_BASE}/api/create-room`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      })

      const data = await response.json()

      if (response.ok) {
        // Navigate to room with user name
        navigate(`/room/${data.roomId}?name=${encodeURIComponent(userName)}`)
      } else {
        setError(data.error || "Failed to create room")
      }
    } catch (err) {
      setError("Failed to connect to server")
      console.error("Create room error:", err)
    } finally {
      setLoading(false)
    }
  }

  const joinRoom = async () => {
    if (!roomCode.trim()) {
      setError("Please enter a room code")
      return
    }

    if (!userName.trim()) {
      setError("Please enter your name")
      return
    }

    setLoading(true)
    setError("")

    try {
      // Check if room exists
      const response = await fetch(`${API_BASE}/api/room/${roomCode.toUpperCase()}`)

      if (response.ok) {
        // Navigate to room with user name
        navigate(`/room/${roomCode.toUpperCase()}?name=${encodeURIComponent(userName)}`)
      } else {
        setError("Room not found")
      }
    } catch (err) {
      setError("Failed to connect to server")
      console.error("Join room error:", err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="bg-white p-8 rounded-lg shadow-lg w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Video Call App</h1>
          <p className="text-gray-600">Create or join a video call room</p>
        </div>

        {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">{error}</div>}

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Your Name</label>
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Enter your name"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={loading}
            />
          </div>

          <div className="border-t pt-4">
            <button
              onClick={createRoom}
              disabled={loading}
              className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed mb-4"
            >
              {loading ? "Creating..." : "Create New Room"}
            </button>

            <div className="text-center text-gray-500 mb-4">or</div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Room Code</label>
              <input
                type="text"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="Enter room code"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 mb-4"
                disabled={loading}
              />
              <button
                onClick={joinRoom}
                disabled={loading}
                className="w-full bg-green-600 text-white py-3 px-4 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Joining..." : "Join Room"}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 text-center text-sm text-gray-500">
          <p>Share the room code with others to invite them</p>
        </div>
      </div>
    </div>
  )
}

export default Home
