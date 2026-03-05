const app = require("./src/app");

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`\n🚀 WINKIT API Server is running!`);
  console.log(`📍 Server URL: http://localhost:${PORT}`);
  console.log(`📚 API Documentation: http://localhost:${PORT}/api`);
  console.log(`🌐 Frontend: http://localhost:${PORT}/index.html`);
  console.log(`\n✅ Ready to accept requests...\n`);
});
