import express from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticate } from '../middleware/auth.js';
import {
  verifyMagicToken,
  findOrCreateUser,
  createSession,
  setAuthCookie,
  clearAuthCookie,
  revokeSession,
  sendMagicLink
} from '../services/authService.js';

const router = express.Router();

// Request magic link
router.post('/request-magic-link', asyncHandler(async (req, res) => {
  const { email } = req.body;
  
  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Valid email required' });
  }
  
  // Check if email is allowed
  const allowedUsers = (process.env.ALLOWED_USERS || '').split(',').map(e => e.trim().toLowerCase());
  if (allowedUsers.length > 0 && !allowedUsers.includes(email.toLowerCase())) {
    return res.status(403).json({ error: 'This email is not authorized' });
  }
  
  const token = await sendMagicLink(email);
  
  res.json({ 
    success: true, 
    message: 'Magic link sent to your email',
    // In dev mode, return token for testing
    ...(process.env.NODE_ENV === 'development' && { token })
  });
}));

// Verify magic link token
router.get('/verify', asyncHandler(async (req, res) => {
  const { token } = req.query;
  
  if (!token) {
    return res.status(400).json({ error: 'Token required' });
  }
  
  // Verify magic token
  const decoded = verifyMagicToken(token);
  
  // Find or create user
  const user = await findOrCreateUser(decoded.email);
  
  // Create session
  const { token: authToken, expiresAt } = await createSession(user, req);
  
  // Set cookie
  setAuthCookie(res, authToken, expiresAt);
  
  res.json({ 
    success: true, 
    user: {
      id: user._id,
      email: user.email,
      name: user.name,
      avatar: user.avatar
    }
  });
}));

// Logout
router.post('/logout', authenticate, asyncHandler(async (req, res) => {
  // Revoke session
  await revokeSession(req.session.jti);
  
  // Clear cookie
  clearAuthCookie(res);
  
  res.json({ success: true, message: 'Logged out successfully' });
}));

// Get current user
router.get('/me', authenticate, asyncHandler(async (req, res) => {
  const user = await req.user.populate('partnerId', 'name email avatar');
  
  res.json({
    id: user._id,
    email: user.email,
    name: user.name,
    avatar: user.avatar,
    settings: user.settings,
    streak: user.streak,
    partner: user.partnerId ? {
      id: user.partnerId._id,
      name: user.partnerId.name,
      avatar: user.partnerId.avatar
    } : null,
    createdAt: user.createdAt
  });
}));

// Update profile
router.patch('/me', authenticate, asyncHandler(async (req, res) => {
  const { name, avatar, settings } = req.body;
  
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (avatar !== undefined) updates.avatar = avatar;
  if (settings !== undefined) {
    updates.settings = { ...req.user.settings, ...settings };
  }
  
  const user = await req.user.constructor.findByIdAndUpdate(
    req.user._id,
    updates,
    { new: true }
  );
  
  res.json({
    id: user._id,
    email: user.email,
    name: user.name,
    avatar: user.avatar,
    settings: user.settings
  });
}));

export default router;
