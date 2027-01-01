const socketIO = require("socket.io");

let io;

// Initialize Socket.io
const initializeSocket = (server) => {
  io = socketIO(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
      credentials: true
    }
  });

  // Track connected users
  const connectedUsers = {};
  const userSockets = {}; // userId -> socketId mapping

  io.on("connection", (socket) => {
    console.log(`User connected: ${socket.id}`);

    // User joins with their userId
    socket.on("user_join", (userId) => {
      userSockets[userId] = socket.id;
      connectedUsers[socket.id] = userId;
      console.log(`User ${userId} joined with socket ${socket.id}`);

      // Broadcast user online status
      io.emit("user_online", { userId, socketId: socket.id });
    });

    // Admin joins
    socket.on("admin_join", (adminId) => {
      socket.join("admin_room");
      userSockets[adminId] = socket.id;
      connectedUsers[socket.id] = adminId;
      console.log(`Admin ${adminId} joined admin room`);
      io.to("admin_room").emit("admin_connected", { adminId, socketId: socket.id });
    });

    // New order placed
    socket.on("order_placed", (orderData) => {
      console.log("New order placed:", orderData);
      // Broadcast to all admins
      io.to("admin_room").emit("new_order", orderData);
      // Notify customer
      const customerSocket = userSockets[orderData.customerId];
      if (customerSocket) {
        io.to(customerSocket).emit("order_confirmed", orderData);
      }
    });

    // Order status updated
    socket.on("order_status_updated", (orderData) => {
      console.log("Order status updated:", orderData);
      // Broadcast to admins
      io.to("admin_room").emit("order_status_changed", orderData);
      // Notify customer
      const customerSocket = userSockets[orderData.customerId];
      if (customerSocket) {
        io.to(customerSocket).emit("your_order_updated", orderData);
      }
    });

    // Food item added
    socket.on("food_item_added", (foodItem) => {
      console.log("Food item added:", foodItem);
      io.emit("menu_updated", { action: "add", data: foodItem });
    });

    // Food item updated
    socket.on("food_item_updated", (foodItem) => {
      console.log("Food item updated:", foodItem);
      io.emit("menu_updated", { action: "update", data: foodItem });
    });

    // Food item deleted
    socket.on("food_item_deleted", (foodItemId) => {
      console.log("Food item deleted:", foodItemId);
      io.emit("menu_updated", { action: "delete", data: { id: foodItemId } });
    });

    // Admin broadcasts message
    socket.on("admin_message", (message) => {
      io.emit("admin_notification", message);
    });

    // Disconnect
    socket.on("disconnect", () => {
      const userId = connectedUsers[socket.id];
      if (userId) {
        delete userSockets[userId];
      }
      delete connectedUsers[socket.id];
      console.log(`User disconnected: ${socket.id}`);
      io.emit("user_offline", { userId, socketId: socket.id });
    });

    // Error handling
    socket.on("error", (error) => {
      console.error(`Socket error for ${socket.id}:`, error);
    });
  });

  return io;
};

// Get IO instance
const getIO = () => {
  if (!io) {
    throw new Error("Socket.io not initialized");
  }
  return io;
};

// Emit to specific user
const emitToUser = (userId, event, data) => {
  const socketId = userSockets[userId];
  if (socketId) {
    io.to(socketId).emit(event, data);
  }
};

// Emit to all admins
const emitToAdmins = (event, data) => {
  io.to("admin_room").emit(event, data);
};

// Broadcast to all
const broadcastAll = (event, data) => {
  io.emit(event, data);
};

module.exports = {
  initializeSocket,
  getIO,
  emitToUser,
  emitToAdmins,
  broadcastAll
};
