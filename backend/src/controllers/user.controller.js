const { readUsers, writeUsers } = require("../utils/file.util");
const crypto = require("crypto");

// CREATE - Register new user
exports.createUser = (req, res) => {
  try {
    const users = readUsers();
    const { name, email, password } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({ 
        success: false,
        message: "Name, email, and password are required" 
      });
    }

    // Check if email already exists
    const existingUser = users.find(user => user.email === email);
    if (existingUser) {
      return res.status(400).json({ 
        success: false,
        message: "Email already registered" 
      });
    }

    // Create new user with UUID
    const newUser = {
      id: crypto.randomUUID(),
      name,
      email,
      password, // In production, hash this password!
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    writeUsers(users);

    // Don't send password back
    const { password: _, ...userResponse } = newUser;

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: userResponse
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

// READ - Get all users
exports.getAllUsers = (req, res) => {
  try {
    const users = readUsers();
    // Don't send passwords
    const usersWithoutPasswords = users.map(({ password, ...user }) => user);
    
    res.json({
      success: true,
      count: users.length,
      data: usersWithoutPasswords
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

// READ - Get user by ID
exports.getUserById = (req, res) => {
  try {
    const users = readUsers();
    const user = users.find(user => user.id === req.params.id);

    if (!user) {
      return res.status(404).json({ 
        success: false,
        message: "User not found" 
      });
    }

    // Don't send password
    const { password, ...userResponse } = user;

    res.json({
      success: true,
      data: userResponse
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

// UPDATE - Update user by ID
exports.updateUser = (req, res) => {
  try {
    const users = readUsers();
    const { name, email, password } = req.body;

    const index = users.findIndex(user => user.id === req.params.id);

    if (index === -1) {
      return res.status(404).json({ 
        success: false,
        message: "User not found" 
      });
    }

    // Update user
    users[index] = {
      ...users[index],
      name: name || users[index].name,
      email: email || users[index].email,
      password: password || users[index].password,
      updatedAt: new Date().toISOString()
    };

    writeUsers(users);

    // Don't send password back
    const { password: _, ...userResponse } = users[index];

    res.json({
      success: true,
      message: "User updated successfully",
      data: userResponse
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

// DELETE - Delete user by ID
exports.deleteUser = (req, res) => {
  try {
    const users = readUsers();
    const index = users.findIndex(user => user.id === req.params.id);

    if (index === -1) {
      return res.status(404).json({ 
        success: false,
        message: "User not found" 
      });
    }

    const deletedUser = users.splice(index, 1)[0];
    writeUsers(users);

    // Don't send password back
    const { password, ...userResponse } = deletedUser;

    res.json({
      success: true,
      message: "User deleted successfully",
      data: userResponse
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

// Login user
exports.loginUser = (req, res) => {
  try {
    const users = readUsers();
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ 
        success: false,
        message: "Email and password are required" 
      });
    }

    const user = users.find(u => u.email === email && u.password === password);

    if (!user) {
      return res.status(401).json({ 
        success: false,
        message: "Invalid email or password" 
      });
    }

    const { password: _, ...userResponse } = user;

    res.json({
      success: true,
      message: "Login successful",
      data: userResponse
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};
