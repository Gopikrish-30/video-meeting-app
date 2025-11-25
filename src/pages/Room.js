"use client"

import { useState, useEffect, useRef } from "react"
import { useParams, useNavigate, useSearchParams } from "react-router-dom"
import io from "socket.io-client"
import VideoTile from "../components/VideoTile"
import Navbar from "../components/Navbar"

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || "http://localhost:5000"

function Room() {
  const { roomId } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const userName = searchParams.get("name") || "Anonymous"

  const [socket, setSocket] = useState(null)
  const [localStream, setLocalStream] = useState(null)
  const [remoteStreams, setRemoteStreams] = useState(new Map())
  const [participants, setParticipants] = useState([])
  const [isVideoEnabled, setIsVideoEnabled] = useState(true)
  const [isAudioEnabled, setIsAudioEnabled] = useState(true)
  const [connectionStatus, setConnectionStatus] = useState("connecting")
  const [error, setError] = useState("")

  const localVideoRef = useRef(null)
  const peerConnections = useRef(new Map())

  // WebRTC configuration
  const rtcConfig = {
    iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }],
  }

  useEffect(() => {
    initializeRoom()
    return () => {
      cleanup()
    }
  }, [])

  const initializeRoom = async () => {
    try {
      // Get user media
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      })

      setLocalStream(stream)
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream
      }

      // Initialize socket connection
      const newSocket = io(SOCKET_URL)
      setSocket(newSocket)

      // Socket event listeners
      newSocket.on("connect", () => {
        console.log("Connected to server")
        setConnectionStatus("connected")

        // Join the room
        newSocket.emit("join-room", {
          roomId,
          userName,
        })
      })

      newSocket.on("joined-room", (data) => {
        console.log("Successfully joined room:", data)
        setConnectionStatus("in-room")
      })

      newSocket.on("user-joined", async (data) => {
        console.log("User joined:", data)
        setParticipants((prev) => [...prev.filter((p) => p.userId !== data.userId), data])

        // Create peer connection for new user
        await createPeerConnection(data.userId, true, stream)
      })

      newSocket.on("user-left", (data) => {
        console.log("User left:", data)
        setParticipants((prev) => prev.filter((p) => p.userId !== data.userId))

        // Clean up peer connection
        const pc = peerConnections.current.get(data.userId)
        if (pc) {
          pc.close()
          peerConnections.current.delete(data.userId)
        }

        // Remove remote stream
        setRemoteStreams((prev) => {
          const newStreams = new Map(prev)
          newStreams.delete(data.userId)
          return newStreams
        })
      })

      // Handle incoming offer
      newSocket.on("offer", async (data) => {
        console.log("Received offer from:", data.fromUserId)
        const pc = await createPeerConnection(data.fromUserId, false, stream)

        try {
          await pc.setRemoteDescription(data.offer)
          const answer = await pc.createAnswer()
          await pc.setLocalDescription(answer)

          newSocket.emit("answer", {
            targetUserId: data.fromUserId,
            answer: answer,
          })
        } catch (err) {
          console.error("Error handling offer:", err)
        }
      })

      // Handle incoming answer
      newSocket.on("answer", async (data) => {
        console.log("Received answer from:", data.fromUserId)
        const pc = peerConnections.current.get(data.fromUserId)

        if (pc) {
          try {
            await pc.setRemoteDescription(data.answer)
          } catch (err) {
            console.error("Error handling answer:", err)
          }
        }
      })

      // Handle incoming ICE candidates
      newSocket.on("ice-candidate", async (data) => {
        console.log("Received ICE candidate from:", data.fromUserId)
        const pc = peerConnections.current.get(data.fromUserId)

        if (pc) {
          try {
            await pc.addIceCandidate(data.candidate)
          } catch (err) {
            console.error("Error adding ICE candidate:", err)
          }
        }
      })

      newSocket.on("error", (data) => {
        console.error("Socket error:", data)
        setError(data.message)
      })

      newSocket.on("disconnect", () => {
        console.log("Disconnected from server")
        setConnectionStatus("disconnected")
      })
    } catch (err) {
      console.error("Failed to initialize room:", err)
      setError("Failed to access camera/microphone")
    }
  }

  const createPeerConnection = async (userId, isInitiator, stream) => {
    const pc = new RTCPeerConnection(rtcConfig)
    peerConnections.current.set(userId, pc)

    // Add local stream tracks
    stream.getTracks().forEach((track) => {
      pc.addTrack(track, stream)
    })

    // Handle remote stream
    pc.ontrack = (event) => {
      console.log("Received remote stream from:", userId)
      setRemoteStreams((prev) => new Map(prev.set(userId, event.streams[0])))
    }

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit("ice-candidate", {
          targetUserId: userId,
          candidate: event.candidate,
        })
      }
    }

    // Connection state monitoring
    pc.onconnectionstatechange = () => {
      console.log(`Peer connection with ${userId} state:`, pc.connectionState)
      if (pc.connectionState === "failed") {
        console.log(`Peer connection with ${userId} failed, attempting to restart`)
        // Could implement ICE restart here if needed
      }
    }

    if (isInitiator) {
      try {
        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)

        socket.emit("offer", {
          targetUserId: userId,
          offer: offer,
        })
      } catch (err) {
        console.error("Error creating offer:", err)
      }
    }

    return pc
  }

  const toggleVideo = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0]
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled
        setIsVideoEnabled(videoTrack.enabled)
      }
    }
  }

  const toggleAudio = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0]
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled
        setIsAudioEnabled(audioTrack.enabled)
      }
    }
  }

  const leaveRoom = () => {
    cleanup()
    navigate("/")
  }

  const cleanup = () => {
    // Stop local stream
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop())
    }

    // Close all peer connections
    peerConnections.current.forEach((pc) => pc.close())
    peerConnections.current.clear()

    // Disconnect socket
    if (socket) {
      socket.emit("leave-room")
      socket.disconnect()
    }
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="bg-white p-8 rounded-lg shadow-lg text-center">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Error</h2>
          <p className="text-gray-700 mb-4">{error}</p>
          <button onClick={() => navigate("/")} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
            Go Back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <Navbar
        roomId={roomId}
        participantCount={participants.length + 1}
        connectionStatus={connectionStatus}
        onLeave={leaveRoom}
      />

      <div className="p-4">
        {/* Local video */}
        <div className="mb-4">
          <VideoTile
            stream={localStream}
            userName={`${userName} (You)`}
            isLocal={true}
            isVideoEnabled={isVideoEnabled}
            isAudioEnabled={isAudioEnabled}
            ref={localVideoRef}
          />
        </div>

        {/* Remote videos */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
          {Array.from(remoteStreams.entries()).map(([userId, stream]) => {
            const participant = participants.find((p) => p.userId === userId)
            return (
              <VideoTile key={userId} stream={stream} userName={participant?.userName || "Unknown"} isLocal={false} />
            )
          })}
        </div>

        {/* Controls */}
        <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2">
          <div className="flex space-x-4 bg-gray-800 p-4 rounded-lg">
            <button
              onClick={toggleVideo}
              className={`p-3 rounded-full ${
                isVideoEnabled ? "bg-gray-600 hover:bg-gray-700" : "bg-red-600 hover:bg-red-700"
              } text-white`}
            >
              {isVideoEnabled ? "📹" : "📹"}
            </button>
            <button
              onClick={toggleAudio}
              className={`p-3 rounded-full ${
                isAudioEnabled ? "bg-gray-600 hover:bg-gray-700" : "bg-red-600 hover:bg-red-700"
              } text-white`}
            >
              {isAudioEnabled ? "🎤" : "🎤"}
            </button>
            <button onClick={leaveRoom} className="p-3 rounded-full bg-red-600 hover:bg-red-700 text-white">
              📞
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Room
