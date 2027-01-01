const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const User = require("../models/user.model");

// Validate required environment variables
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error("❌ FATAL: JWT_SECRET environment variable is not set");
  process.exit(1);
}

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1d";
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || "";
const googleClient = GOOGLE_CLIENT_ID ? new OAuth2Client(GOOGLE_CLIENT_ID) : null;

const toUserResponse = (userDoc) => ({
  id: userDoc._id,
  name: userDoc.name,
  email: userDoc.email,
  phone: userDoc.phone || "",
  profilePic: userDoc.profilePic,
  googleId: userDoc.googleId || "",
  role: userDoc.role || "customer",
  address: userDoc.address || {},
  authProvider: userDoc.authProvider,
  lastLoginAt: userDoc.lastLoginAt,
  loginCount: userDoc.loginCount,
  isActive: userDoc.isActive,
  createdAt: userDoc.createdAt,
  updatedAt: userDoc.updatedAt
});

const signToken = (userDoc) => {
  return jwt.sign(
    {
      id: userDoc._id,
      email: userDoc.email,
      name: userDoc.name,
      role: userDoc.role || "customer"
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

const recordSuccessfulLogin = async (userDoc) => {
  userDoc.lastLoginAt = new Date();
  userDoc.loginCount = (userDoc.loginCount || 0) + 1;
  await userDoc.save();
};

exports.createUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and password are required"
      });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "Email already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const profilePic = req.file ? `/uploads/profiles/${req.file.filename}` : "";

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      profilePic,
      authProvider: "local",
      role: "customer"
    });

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: toUserResponse(user)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({
      success: true,
      count: users.length,
      data: users.map(toUserResponse)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    res.json({
      success: true,
      data: toUserResponse(user)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    if (name) user.name = name.trim();
    if (email) user.email = email.toLowerCase().trim();
    if (password) user.password = await bcrypt.hash(password, 10);
    if (req.file) user.profilePic = `/uploads/profiles/${req.file.filename}`;

    await user.save();

    res.json({
      success: true,
      message: "User updated successfully",
      data: toUserResponse(user)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    res.json({
      success: true,
      message: "User deleted successfully",
      data: toUserResponse(user)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required"
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || !user.password) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    await recordSuccessfulLogin(user);
    const token = signToken(user);

    res.json({
      success: true,
      message: "Login successful",
      token,
      data: toUserResponse(user)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

exports.googleLogin = async (req, res) => {
  try {
    // Accept either `credential` (new Google Identity Services) or `token` (legacy)
    const idToken = req.body?.credential || req.body?.token || req.body?.idToken;

    if (!idToken) {
      return res.status(400).json({
        success: false,
        message: "Google credential is required"
      });
    }

    if (!googleClient) {
      return res.status(500).json({
        success: false,
        message: "Google login is not configured on server"
      });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: idToken,
      audience: GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();
    if (!payload?.email) {
      return res.status(400).json({
        success: false,
        message: "Invalid Google account data"
      });
    }

    let user = await User.findOne({ email: payload.email.toLowerCase() });

    if (!user) {
      user = await User.create({
        name: payload.name || payload.email.split("@")[0],
        email: payload.email.toLowerCase(),
        profilePic: payload.picture || "",
        googleId: payload.sub || "",
        authProvider: "google",
        role: "customer"
      });
    } else {
      user.authProvider = "google";
      if (!user.googleId && payload.sub) user.googleId = payload.sub;
      if (!user.profilePic && payload.picture) user.profilePic = payload.picture;
    }

    await recordSuccessfulLogin(user);
    const token = signToken(user);

    res.json({
      success: true,
      message: "Google login successful",
      token,
      data: toUserResponse(user)
    });
  } catch (error) {
    res.status(401).json({
      success: false,
      message: "Google login failed",
      error: error.message
    });
  }
};
