const { createServer } = require("http");
const { Server } = require("socket.io");

let io;

const createHttpServer = (app) => {
  const server = createServer(app);

  io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  const usersInRoom = {}; // socket.id → chatId mapping

  io.on("connection", (socket) => {
    console.log("✅ Socket connected:", socket.id);

    socket.onAny((event, ...args) => {
      console.log(`📥 Event: ${event}`, args);
    });

    socket.on("joinChat", (chatId) => {
      socket.join(String(chatId));
      usersInRoom[socket.id] = chatId;
      console.log(`🟢 ${socket.id} joined chat ${chatId}`);
    });

    socket.on("disconnect", () => {
      console.log("❌ Socket disconnected:", socket.id);
      delete usersInRoom[socket.id];
    });
  });

  return server;
};

const getIO = () => io;
module.exports = createHttpServer;
module.exports.getIO = getIO;
