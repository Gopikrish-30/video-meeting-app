"use client"

function Navbar({ roomId, participantCount, connectionStatus, onLeave }) {
  const getStatusColor = () => {
    switch (connectionStatus) {
      case "connected":
      case "in-room":
        return "text-green-400"
      case "connecting":
        return "text-yellow-400"
      case "disconnected":
        return "text-red-400"
      default:
        return "text-gray-400"
    }
  }

  const getStatusText = () => {
    switch (connectionStatus) {
      case "connected":
        return "Connected"
      case "in-room":
        return "In Room"
      case "connecting":
        return "Connecting..."
      case "disconnected":
        return "Disconnected"
      default:
        return "Unknown"
    }
  }

  return (
    <nav className="bg-gray-800 text-white p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h1 className="text-xl font-bold">Video Chat</h1>
          <div className="flex items-center space-x-2">
            <span className="text-gray-300">Room:</span>
            <span className="font-mono bg-gray-700 px-2 py-1 rounded">{roomId}</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-gray-300">Participants:</span>
            <span className="font-semibold">{participantCount}</span>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div
              className={`w-2 h-2 rounded-full ${
                connectionStatus === "in-room" || connectionStatus === "connected"
                  ? "bg-green-400"
                  : connectionStatus === "connecting"
                    ? "bg-yellow-400"
                    : "bg-red-400"
              }`}
            ></div>
            <span className={`text-sm ${getStatusColor()}`}>{getStatusText()}</span>
          </div>

          <button onClick={onLeave} className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded text-sm font-medium">
            Leave Room
          </button>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
