const http = require("http");
const app = require("./src/app");
const connectDb = require("./src/config/db");
const { initializeSocket } = require("./src/config/socket");

const PORT = process.env.PORT || 3001;

const startServer = async () => {
  try {
    await connectDb();

    // Create HTTP server for Socket.io
    const server = http.createServer(app);

    // Initialize Socket.io
    initializeSocket(server);

    server.listen(PORT, () => {
      console.log(`\n🚀 FOODFOOD API Server is running!`);
      console.log(`📍 Server URL: http://localhost:${PORT}`);
      console.log(`📚 API Documentation: http://localhost:${PORT}/api`);
      console.log(`🌐 Frontend: http://localhost:${PORT}/index.html`);
      console.log(`📡 WebSocket enabled for real-time updates`);
      console.log(`\n✅ Ready to accept requests...\n`);
    });
  } catch (error) {
    console.error("Failed to connect to MongoDB:", error.message);
    process.exit(1);
  }
};

startServer();
