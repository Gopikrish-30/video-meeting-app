import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import io from 'socket.io-client';
import Peer from 'simple-peer';

// Video component to display peer streams
const Video = ({ peer }) => {
  const ref = useRef();

  useEffect(() => {
    if (peer) {
      peer.on('stream', stream => {
        if (ref.current) {
          ref.current.srcObject = stream;
        }
      });
    }
    
    return () => {
      if (ref.current && ref.current.srcObject) {
        ref.current.srcObject.getTracks().forEach(track => track.stop());
        ref.current.srcObject = null;
      }
    };
  }, [peer]);

  return <video ref={ref} autoPlay playsInline />;
};

function App() {
  const [roomId, setRoomId] = useState('');
  const [userId, setUserId] = useState('');
  const [stream, setStream] = useState(null);
  const [peers, setPeers] = useState([]);
  const [inRoom, setInRoom] = useState(false);
  
  const socketRef = useRef();
  const userVideoRef = useRef();
  const peersRef = useRef([]);

  useEffect(() => {
    setUserId(`user-${Math.floor(Math.random() * 1000000)}`);
  }, []);

  const createRoom = async () => {
    try {
      // First get user media
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      userVideoRef.current.srcObject = stream;
      setStream(stream);
      
      // Create a room via API first
      const response = await fetch('http://localhost:5000/api/create-room', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      
      const data = await response.json();
      const newRoomId = data.roomId;
      setRoomId(newRoomId);
      console.log('Room created with ID:', newRoomId);
      
      // Connect to socket
      socketRef.current = io('http://localhost:5000', {
        transports: ['websocket'],
        reconnection: true
      });
      
      // Set up socket event handlers before joining
      setupSocketHandlers(stream);
      
      // Join the room
      socketRef.current.emit('join-room', { 
        roomId: newRoomId, 
        userId: userId 
      });
      
      setInRoom(true);
    } catch (err) {
      console.error('Error creating room:', err);
      alert('Error creating room: ' + err.message);
    }
  };
  
  const setupSocketHandlers = (stream) => {
    // Handle successful room join
    socketRef.current.on('joined-room', (data) => {
      console.log('Successfully joined room:', data);
      setInRoom(true);
      
      // If there are existing users in the room, we'll receive them here
      if (data.users && data.users.length > 0) {
        console.log('Existing users in room:', data.users);
      }
    });
    
    // Handle error joining room
    socketRef.current.on('error', (data) => {
      console.error('Error from server:', data);
      alert(data.message || 'An error occurred');
    });
    
    // Handle when another user joins
    socketRef.current.on('user-joined', (data) => {
      console.log('User joined:', data);
      const { userId: newUserId } = data;
      
      // Create peer connection to the new user
      const peer = new Peer({
        initiator: true,
        trickle: false,
        stream,
      });
      
      // When we have an offer ready, send it to the new participant
      peer.on('signal', (offer) => {
        console.log('Sending offer to:', newUserId);
        socketRef.current.emit('offer', {
          targetUserId: newUserId,
          fromUserId: userId,
          offer
        });
      });
      
      // When we receive their stream, display it
      peer.on('stream', (remoteStream) => {
        console.log('Received stream from:', newUserId);
        setPeers(prevPeers => [...prevPeers, { peerId: newUserId, peer, stream: remoteStream }]);
      });
      
      // Store the peer connection
      peersRef.current.push({ peerId: newUserId, peer });
    });
      
    // Handle receiving an offer from another user
    socketRef.current.on('offer', (data) => {
      const { fromUserId, offer } = data;
      console.log('Received offer from:', fromUserId);
      
      // Create a peer to answer the offer
      const peer = new Peer({
        initiator: false,
        trickle: false,
        stream,
      });
      
      // Apply the received offer
      peer.signal(offer);
      
      // When we have an answer ready, send it back
      peer.on('signal', (answer) => {
        console.log('Sending answer to:', fromUserId);
        socketRef.current.emit('answer', {
          targetUserId: fromUserId,
          fromUserId: userId,
          answer
        });
      });
      
      // When we receive their stream, display it
      peer.on('stream', (remoteStream) => {
        console.log('Received stream from:', fromUserId);
        setPeers(prevPeers => [...prevPeers, { peerId: fromUserId, peer, stream: remoteStream }]);
      });
      
      // Store the peer connection
      peersRef.current.push({ peerId: fromUserId, peer });
      setPeers(prevPeers => [...prevPeers, { peerId: fromUserId, peer }]);
    });
    
    // Handle receiving an answer to our offer
    socketRef.current.on('answer', (data) => {
      const { fromUserId, answer } = data;
      console.log('Received answer from:', fromUserId);
      const peerObj = peersRef.current.find(p => p.peerId === fromUserId);
      if (peerObj) {
        peerObj.peer.signal(answer);
      } else {
        console.warn('No peer found for user:', fromUserId);
      }
    });
    
    // Handle ICE candidates
    socketRef.current.on('ice-candidate', (data) => {
      const { fromUserId, candidate } = data;
      console.log('Received ICE candidate from:', fromUserId);
      const peerObj = peersRef.current.find(p => p.peerId === fromUserId);
      if (peerObj) {
        peerObj.peer.signal({ candidate });
      } else {
        console.warn('No peer found for ICE candidate from user:', fromUserId);
      }
    });
    
    // Handle user disconnection
    socketRef.current.on('user-left', (data) => {
      const { userId: leftUserId } = data;
      console.log('User left:', leftUserId);
      const peerObj = peersRef.current.find(p => p.peerId === leftUserId);
      if (peerObj) {
        peerObj.peer.destroy();
      }
      
      const remainingPeers = peersRef.current.filter(p => p.peerId !== leftUserId);
      peersRef.current = remainingPeers;
      setPeers(remainingPeers);
    });
  };

  const joinRoom = async () => {
    try {
      if (!roomId) {
        alert('Please enter a room ID');
        return;
      }
      
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      userVideoRef.current.srcObject = stream;
      setStream(stream);
      
      // First check if the room exists
      const response = await fetch(`http://localhost:5000/api/room/${roomId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      
      if (!response.ok) {
        alert('Room not found. Please check the room ID.');
        return;
      }
      
      // Connect to socket
      socketRef.current = io('http://localhost:5000', {
        transports: ['websocket'],
        reconnection: true
      });
      
      // Set up socket event handlers before joining
      setupSocketHandlers(stream);
      
      // Join the room
      socketRef.current.emit('join-room', { 
        roomId: roomId, 
        userId: userId 
      });
      
      console.log('Joining room with ID:', roomId, 'as user:', userId);
      setInRoom(true);
    } catch (err) {
      console.error('Error joining room:', err);
      alert('Error joining room: ' + err.message);
    }
  };

  const createPeer = (userId, myId, stream) => {
    const peer = new Peer({
      initiator: true,
      trickle: false,
      stream,
    });
    
    peer.on('signal', signal => {
      socketRef.current.emit('sending-signal', { userId, myId, signal });
    });
    
    return peer;
  };

  const addPeer = (userId, myId, stream) => {
    const peer = new Peer({
      initiator: false,
      trickle: false,
      stream,
    });
    
    peer.on('signal', signal => {
      socketRef.current.emit('returning-signal', { userId, myId, signal });
    });
    
    return peer;
  };

  const leaveRoom = () => {
    if (socketRef.current) {
      socketRef.current.emit('leave-room', { roomId, userId });
      socketRef.current.disconnect();
    }
    
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    
    if (peersRef.current) {
      peersRef.current.forEach(peer => peer.peer.destroy());
    }
    
    peersRef.current = [];
    setRoomId('');
    setStream(null);
    setPeers([]);
    setInRoom(false);
  };

  return (
    <div className="App">
      <h1>Video Chat App</h1>
      {!inRoom ? (
        <div className="join-container">
          <div className="create-room">
            <button onClick={createRoom}>Create New Room</button>
          </div>
          <div className="join-room">
            <input 
              type="text" 
              placeholder="Enter Room ID" 
              value={roomId} 
              onChange={e => setRoomId(e.target.value)} 
            />
            <button onClick={joinRoom}>Join Room</button>
          </div>
        </div>
      ) : (
        <div className="room-container">
          <h2>Room ID: {roomId}</h2>
          <div className="video-container">
            <div className="video-item">
              <video ref={userVideoRef} autoPlay muted playsInline />
              <p>You</p>
            </div>
            {peers.map((peer, index) => (
              <div key={peer.peerId} className="video-item">
                <Video peer={peer.peer} />
                <p>Peer {index + 1}</p>
              </div>
            ))}
          </div>
          <button className="leave-btn" onClick={leaveRoom}>Leave Room</button>
        </div>
      )}
    </div>
  );
}

export default App;