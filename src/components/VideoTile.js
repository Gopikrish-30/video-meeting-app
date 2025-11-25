"use client"

import { forwardRef, useEffect, useRef } from "react"

const VideoTile = forwardRef(
  ({ stream, userName, isLocal = false, isVideoEnabled = true, isAudioEnabled = true }, ref) => {
    const videoRef = useRef(null)

    // Use the forwarded ref for local video, internal ref for remote videos
    const actualRef = isLocal ? ref : videoRef

    useEffect(() => {
      if (!isLocal && stream && actualRef.current) {
        actualRef.current.srcObject = stream
      }
    }, [stream, isLocal, actualRef])

    return (
      <div className="relative bg-gray-800 rounded-lg overflow-hidden aspect-video">
        <video
          ref={actualRef}
          autoPlay
          playsInline
          muted={isLocal} // Mute local video to prevent feedback
          className="w-full h-full object-cover"
        />

        {/* User name overlay */}
        <div className="absolute bottom-2 left-2 bg-black bg-opacity-50 text-white px-2 py-1 rounded text-sm">
          {userName}
        </div>

        {/* Video/Audio status indicators */}
        <div className="absolute top-2 right-2 flex space-x-1">
          {!isVideoEnabled && <div className="bg-red-600 text-white p-1 rounded text-xs">📹</div>}
          {!isAudioEnabled && <div className="bg-red-600 text-white p-1 rounded text-xs">🎤</div>}
        </div>

        {/* Placeholder when video is disabled */}
        {!isVideoEnabled && (
          <div className="absolute inset-0 bg-gray-700 flex items-center justify-center">
            <div className="text-white text-center">
              <div className="text-4xl mb-2">👤</div>
              <div className="text-sm">{userName}</div>
            </div>
          </div>
        )}
      </div>
    )
  },
)

VideoTile.displayName = "VideoTile"

export default VideoTile
