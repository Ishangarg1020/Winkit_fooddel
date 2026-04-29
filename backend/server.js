const app = require("./src/app");
const connectDb = require("./src/config/db");

const PORT = process.env.PORT || 3001;

const startServer = async () => {
  try {
    await connectDb();

    app.listen(PORT, () => {
      console.log(`\n🚀 WINKIT API Server is running!`);
      console.log(`📍 Server URL: http://localhost:${PORT}`);
      console.log(`📚 API Documentation: http://localhost:${PORT}/api`);
      console.log(`🌐 Frontend: http://localhost:${PORT}/index.html`);
      console.log(`\n✅ Ready to accept requests...\n`);
    });
  } catch (error) {
    console.error("Failed to connect to MongoDB:", error.message);
    process.exit(1);
  }
};

startServer();
