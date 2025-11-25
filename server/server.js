const express = require("express")
const http = require("http")
const socketIo = require("socket.io")
const cors = require("cors")
const { v4: uuidv4 } = require("uuid")

const app = express()
const server = http.createServer(app)

// Configure CORS for Socket.IO
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true,
  },
})

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
)
app.use(express.json())

// Store active rooms and their participants
const rooms = new Map()

// API Routes
app.get("/health", (req, res) => {
  res.json({ status: "Server is running", rooms: rooms.size })
})

// Create a new room
app.post("/api/create-room", (req, res) => {
  const roomId = uuidv4().substring(0, 8).toUpperCase() // Short room code
  rooms.set(roomId, {
    id: roomId,
    participants: new Set(),
    createdAt: new Date(),
  })

  console.log(`Room created: ${roomId}`)
  res.json({ roomId, message: "Room created successfully" })
})

// Get room info
app.get("/api/room/:roomId", (req, res) => {
  const { roomId } = req.params
  const room = rooms.get(roomId.toUpperCase())

  if (!room) {
    return res.status(404).json({ error: "Room not found" })
  }

  res.json({
    roomId: room.id,
    participantCount: room.participants.size,
    createdAt: room.createdAt,
  })
})

// Socket.IO connection handling
io.on("connection", (socket) => {
  console.log(`User connected: ${socket.id}`)

  // Join room
  socket.on("join-room", (data) => {
    const { roomId, userName, userId } = data
    const roomKey = roomId.toUpperCase()
    const room = rooms.get(roomKey)

    if (!room) {
      socket.emit("error", { message: "Room not found" })
      return
    }

    // Join the socket room
    socket.join(roomKey)
    socket.roomId = roomKey
    socket.userName = userName || userId || `User-${socket.id.substring(0, 4)}`

    // Add to participants
    room.participants.add(socket.id)

    console.log(`${socket.userName} joined room: ${roomKey}`)

    // Notify user they joined successfully
    socket.emit("joined-room", {
      roomId: roomKey,
      userName: socket.userName,
      participantCount: room.participants.size,
    })

    // Notify other participants
    socket.to(roomKey).emit("user-joined", {
      userId: socket.id,
      userName: socket.userName,
      participantCount: room.participants.size,
    })
  })

  // WebRTC Signaling Messages

  // Handle offer
  socket.on("offer", (data) => {
    const { targetUserId, offer } = data
    socket.to(targetUserId).emit("offer", {
      fromUserId: socket.id,
      fromUserName: socket.userName,
      offer,
    })
  })

  // Handle answer
  socket.on("answer", (data) => {
    const { targetUserId, answer } = data
    socket.to(targetUserId).emit("answer", {
      fromUserId: socket.id,
      fromUserName: socket.userName,
      answer,
    })
  })

  // Handle ICE candidates
  socket.on("ice-candidate", (data) => {
    const { targetUserId, candidate } = data
    socket.to(targetUserId).emit("ice-candidate", {
      fromUserId: socket.id,
      candidate,
    })
  })

  // Handle disconnect
  socket.on("disconnect", () => {
    console.log(`User disconnected: ${socket.id}`)

    if (socket.roomId) {
      const room = rooms.get(socket.roomId)
      if (room) {
        room.participants.delete(socket.id)

        // Notify other participants
        socket.to(socket.roomId).emit("user-left", {
          userId: socket.id,
          userName: socket.userName,
          participantCount: room.participants.size,
        })

        // Clean up empty rooms
        if (room.participants.size === 0) {
          rooms.delete(socket.roomId)
          console.log(`Room ${socket.roomId} deleted (empty)`)
        }
      }
    }
  })

  // Handle manual leave
  socket.on("leave-room", () => {
    if (socket.roomId) {
      const room = rooms.get(socket.roomId)
      if (room) {
        room.participants.delete(socket.id)

        socket.to(socket.roomId).emit("user-left", {
          userId: socket.id,
          userName: socket.userName,
          participantCount: room.participants.size,
        })

        socket.leave(socket.roomId)
        socket.roomId = null
        socket.userName = null

        // Clean up empty rooms
        if (room.participants.size === 0) {
          rooms.delete(socket.roomId)
        }
      }
    }
  })
})

const PORT = process.env.PORT || 5000
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`)
  console.log(`📡 Socket.IO server ready for connections`)
  console.log(`🌐 Client URL: ${process.env.CLIENT_URL || "http://localhost:3000"}`)
})
