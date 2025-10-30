// client.js
const { io } = require("socket.io-client");

// Take dynamic args from command line or env
const SERVER_URL = process.argv[2] || process.env.SOCKET_URL || "https://6d3de259fac2.ngrok-free.app";
const chatId = process.argv[3] || process.env.CHAT_ID || 5;
const orderId = process.argv[4] || process.env.ORDER_ID || 59;
const userId = process.argv[5] || process.env.USER_ID || 1;

console.log("🔗 Connecting to:", SERVER_URL);
console.log(`📦 Chat: ${chatId}, Order: ${orderId}, User: ${userId}`);

const socket = io(SERVER_URL, {
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
  transports: ["websocket"],
});

socket.on("connect", () => {
  console.log("✅ Connected to Socket.IO server:", socket.id);

  // Join chat room
  socket.emit("joinChat", String(chatId));

  // Join order room
  socket.emit("joinOrderRoom", { orderId, userId });

  // Optional: Send operator location after 1s
  setTimeout(() => {
    socket.emit("operatorLiveLocation", {
      orderId,
      id: userId,
      lat: 24.8607,
      long: 67.0011,
    });
  }, 1000);
});

// Listen for updates
socket.on("newMessage", (data) => {
  console.log("💬 New message received:", data);
});

socket.on("operatorLocationUpdate", (data) => {
  console.log("📍 Operator Location Update:", data);
});

socket.on("userLocationUpdate", (data) => {
  console.log("👤 User Location Update:", data);
});

socket.on("disconnect", (reason) => {
  console.warn("⚠️ Disconnected:", reason);
});

socket.on("connect_error", (err) => {
  console.error("❌ Connection Error:", err.message);
});
