import jwt from 'jsonwebtoken';
import { Session, User } from '../models/index.js';

// Extract and verify JWT from cookie
export const authenticate = async (req, res, next) => {
  try {
    const token = req.cookies.auth_token;
    
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // Verify JWT
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ error: 'Session expired' });
      }
      return res.status(401).json({ error: 'Invalid token' });
    }
    
    // Check if session exists and is valid
    const session = await Session.findOne({ jti: decoded.jti });
    
    if (!session || !session.isValid()) {
      res.clearCookie('auth_token');
      return res.status(401).json({ error: 'Session invalid or revoked' });
    }
    
    // Get user
    const user = await User.findById(decoded.userId);
    
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }
    
    // Attach user and session to request
    req.user = user;
    req.session = session;
    req.userId = user._id;
    
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
};

// Optional auth - doesn't fail if no token
export const optionalAuth = async (req, res, next) => {
  const token = req.cookies.auth_token;
  
  if (!token) {
    return next();
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const session = await Session.findOne({ jti: decoded.jti });
    
    if (session && session.isValid()) {
      const user = await User.findById(decoded.userId);
      if (user) {
        req.user = user;
        req.session = session;
        req.userId = user._id;
      }
    }
  } catch (err) {
    // Ignore errors for optional auth
  }
  
  next();
};

// Check if user is one of the allowed users
export const requireAllowedUser = (req, res, next) => {
  const allowedUsers = (process.env.ALLOWED_USERS || '').split(',').map(e => e.trim().toLowerCase());
  
  if (allowedUsers.length === 0) {
    return next(); // No restriction if not configured
  }
  
  if (!allowedUsers.includes(req.user.email.toLowerCase())) {
    return res.status(403).json({ error: 'Access denied' });
  }
  
  next();
};
