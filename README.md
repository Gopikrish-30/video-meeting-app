# WebRTC Video Chat Application

A full-stack video chat application built with React, Node.js, Express, Socket.IO, and WebRTC.

## Features

- Create unique room codes for video calls
- Join rooms using room codes
- Real-time video and audio communication
- Participant management
- Camera and microphone controls
- Responsive design with Tailwind CSS

## Project Structure

\`\`\`
/
├── server/          # Node.js + Express + Socket.IO backend
│   ├── server.js    # Main server file
│   ├── package.json # Server dependencies
│   └── README.md    # Server documentation
├── client/          # React frontend (traditional React app)
│   ├── src/         # React source files
│   ├── public/      # Static files
│   └── package.json # Client dependencies
└── src/             # Next.js version (alternative frontend)
    ├── pages/       # Next.js pages
    └── components/  # Shared components
\`\`\`

## Quick Start

### 1. Install Dependencies

**Server:**
\`\`\`bash
cd server
npm install
\`\`\`

**Client:**
\`\`\`bash
cd client
npm install
\`\`\`

### 2. Environment Setup

**Server (.env):**
\`\`\`
PORT=5000
CLIENT_URL=http://localhost:3000
\`\`\`

**Client (.env):**
\`\`\`
REACT_APP_API_URL=http://localhost:5000
REACT_APP_SOCKET_URL=http://localhost:5000
\`\`\`

### 3. Run the Application

**Start the server (Terminal 1):**
\`\`\`bash
cd server
npm start
\`\`\`

**Start the client (Terminal 2):**
\`\`\`bash
cd client
npm start
\`\`\`

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## How to Use

1. **Create a Room:**
   - Enter your name
   - Click "Create New Room"
   - Share the generated room code with others

2. **Join a Room:**
   - Enter your name
   - Enter the room code
   - Click "Join Room"

3. **Video Chat:**
   - Allow camera/microphone access when prompted
   - Use controls to toggle video/audio
   - Click "Leave Room" to exit

## Network Usage

The application works on:
- **Localhost:** Perfect for local development and testing
- **Local Network:** Share your computer's IP address (e.g., http://192.168.1.100:3000) with others on the same network
- **Production:** Deploy server to Heroku/Railway and client to Vercel/Netlify

## WebRTC Configuration

The app uses Google's STUN servers for NAT traversal:
- stun:stun.l.google.com:19302
- stun:stun1.l.google.com:19302

For production use behind firewalls, you may need TURN servers.

## Browser Support

- Chrome/Chromium (recommended)
- Firefox
- Safari (iOS 11+)
- Edge

## Troubleshooting

**Camera/Microphone Access:**
- Ensure HTTPS in production
- Check browser permissions
- Try different browsers

**Connection Issues:**
- Check firewall settings
- Verify server is running on correct port
- Ensure client can reach server API

**No Video/Audio:**
- Check WebRTC peer connection logs in browser console
- Verify STUN servers are accessible
- Consider TURN servers for restrictive networks

## Development

**Server Development:**
\`\`\`bash
cd server
npm run dev  # Uses nodemon for auto-restart
\`\`\`

**Client Development:**
\`\`\`bash
cd client
npm start  # Hot reload enabled
\`\`\`

## Deployment

**Server (Heroku):**
1. Create Heroku app
2. Set environment variables
3. Deploy server/ directory

**Client (Vercel):**
1. Build client: `npm run build`
2. Deploy build/ directory
3. Set environment variables

## License

MIT License - feel free to use for personal and commercial projects.
