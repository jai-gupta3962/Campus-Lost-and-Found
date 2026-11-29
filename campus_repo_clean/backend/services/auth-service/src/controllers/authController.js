const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'campus_lost_and_found_dev_secret_key_s24cseu0683';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

/**
 * Register a new student account
 * POST /api/auth/register
 */
async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Name, email, and password are required fields.',
      });
    }

    // Public registration always creates STUDENT role to prevent privilege escalation
    const validRole = 'STUDENT';

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const dbStatus = await db.checkDbConnection();
    if (!dbStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database is currently unreachable. Start PostgreSQL service to persist users.',
        databaseStatus: dbStatus,
      });
    }

    const newUser = await User.create({
      name,
      email,
      passwordHash,
      role: validRole,
    });

    const token = jwt.sign(
      { id: newUser.id, email: newUser.email, role: newUser.role, name: newUser.name },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return res.status(201).json({
      success: true,
      message: 'User registered successfully.',
      data: {
        user: newUser,
        token,
      },
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        success: false,
        error: 'Email already registered. Please login.',
      });
    }
    next(error);
  }
}

/**
 * Login existing user
 * POST /api/auth/login
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password are required.',
      });
    }

    const dbStatus = await db.checkDbConnection();
    if (!dbStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database is currently unreachable. Start PostgreSQL to authenticate users.',
        databaseStatus: dbStatus,
      });
    }

    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password.',
      });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return res.json({
      success: true,
      message: 'Login successful.',
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          created_at: user.created_at,
        },
        token,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get current user profile from token & DB
 * GET /api/auth/me
 */
async function getProfile(req, res, next) {
  try {
    const dbStatus = await db.checkDbConnection();
    if (dbStatus.connected && req.user?.id) {
      const freshUser = await User.findById(req.user.id);
      if (!freshUser) {
        return res.status(401).json({
          success: false,
          error: 'User account no longer exists.',
        });
      }
      return res.json({
        success: true,
        data: { user: freshUser },
      });
    }

    return res.json({
      success: true,
      data: {
        user: req.user,
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  login,
  getProfile,
};
