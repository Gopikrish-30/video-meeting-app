# WebRTC Signaling Server

Express + Socket.IO server for WebRTC video chat signaling.

## Features

- Create unique room codes
- Join rooms with room codes
- WebRTC signaling (offer, answer, ICE candidates)
- Real-time participant management
- Automatic room cleanup

## Installation

\`\`\`bash
npm install
\`\`\`

## Running the Server

Development mode:
\`\`\`bash
npm run dev
\`\`\`

Production mode:
\`\`\`bash
npm start
\`\`\`

## API Endpoints

- `POST /api/create-room` - Create a new room
- `GET /api/room/:roomId` - Get room information
- `GET /health` - Server health check

## Socket Events

### Client to Server
- `join-room` - Join a room
- `offer` - Send WebRTC offer
- `answer` - Send WebRTC answer
- `ice-candidate` - Send ICE candidate
- `leave-room` - Leave current room

### Server to Client
- `joined-room` - Confirmation of joining room
- `user-joined` - New user joined room
- `user-left` - User left room
- `offer` - Received WebRTC offer
- `answer` - Received WebRTC answer
- `ice-candidate` - Received ICE candidate
- `error` - Error message

## Environment Variables

- `PORT` - Server port (default: 5000)
- `CLIENT_URL` - Frontend URL for CORS (default: http://localhost:3000)
