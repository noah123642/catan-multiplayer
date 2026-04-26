const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// In-memory room storage. Free hosting may reset this when the server sleeps/restarts.
const rooms = new Map();

app.get('/api/rooms/:code', (req, res) => {
  const code = String(req.params.code || '').toUpperCase();
  const room = rooms.get(code);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  res.json(room);
});

io.on('connection', (socket) => {
  socket.on('joinSocketRoom', (code) => {
    code = String(code || '').toUpperCase();
    socket.join(code);
    const room = rooms.get(code);
    if (room) socket.emit('roomUpdated', room);
  });

  socket.on('saveRoom', ({ code, room }) => {
    code = String(code || '').toUpperCase();
    if (!code || !room) return;
    room.lastSavedAt = Date.now();
    rooms.set(code, room);
    socket.join(code);
    io.to(code).emit('roomUpdated', room);
  });

  socket.on('deleteRoom', (code) => {
    code = String(code || '').toUpperCase();
    rooms.delete(code);
    io.to(code).emit('roomDeleted');
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Catan multiplayer server running on http://localhost:${PORT}`);
});
