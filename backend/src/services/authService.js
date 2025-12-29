import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { User, Session } from '../models/index.js';
import { sendEmail } from './emailService.js';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const SESSION_EXPIRY_DAYS = parseInt(process.env.SESSION_EXPIRY_DAYS) || 90;
const MAGIC_LINK_EXPIRY = '15m'; // 15 minutes

// Generate magic link token
export const generateMagicToken = (email) => {
  return jwt.sign(
    { email, type: 'magic_link' },
    JWT_SECRET,
    { expiresIn: MAGIC_LINK_EXPIRY }
  );
};

// Verify magic link token
export const verifyMagicToken = (token) => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.type !== 'magic_link') {
      throw new Error('Invalid token type');
    }
    return decoded;
  } catch (error) {
    throw new Error('Invalid or expired magic link');
  }
};

// Create session and generate auth token
export const createSession = async (user, req) => {
  const jti = uuidv4();
  const expiresAt = new Date(Date.now() + SESSION_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
  
  // Create session in database
  const session = await Session.create({
    userId: user._id,
    jti,
    expiresAt,
    userAgent: req.headers['user-agent'] || '',
    ip: req.ip || req.connection.remoteAddress
  });
  
  // Generate JWT
  const token = jwt.sign(
    { userId: user._id, jti },
    JWT_SECRET,
    { expiresIn: `${SESSION_EXPIRY_DAYS}d` }
  );
  
  return { token, session, expiresAt };
};

// Set auth cookie
export const setAuthCookie = (res, token, expiresAt) => {
  res.cookie('auth_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    expires: expiresAt,
    path: '/'
  });
};

// Clear auth cookie
export const clearAuthCookie = (res) => {
  res.clearCookie('auth_token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/'
  });
};

// Revoke session
export const revokeSession = async (jti) => {
  await Session.findOneAndUpdate(
    { jti },
    { revokedAt: new Date() }
  );
};

// Revoke all user sessions
export const revokeAllUserSessions = async (userId) => {
  await Session.updateMany(
    { userId, revokedAt: null },
    { revokedAt: new Date() }
  );
};

// Find or create user
export const findOrCreateUser = async (email) => {
  let user = await User.findOne({ email: email.toLowerCase() });
  
  if (!user) {
    // Check if this email is allowed
    const allowedUsers = (process.env.ALLOWED_USERS || '').split(',').map(e => e.trim().toLowerCase());
    
    if (allowedUsers.length > 0 && !allowedUsers.includes(email.toLowerCase())) {
      throw new Error('Email not authorized');
    }
    
    user = await User.create({
      email: email.toLowerCase()
    });
    
    // If there's another user, link them as partners
    const existingUsers = await User.find({ _id: { $ne: user._id } });
    if (existingUsers.length === 1) {
      const partner = existingUsers[0];
      user.partnerId = partner._id;
      partner.partnerId = user._id;
      await Promise.all([user.save(), partner.save()]);
    }
  }
  
  return user;
};

// Send magic link email
export const sendMagicLink = async (email) => {
  const token = generateMagicToken(email);
  const magicLink = `${process.env.FRONTEND_URL}/auth/verify?token=${token}`;
  
  // In development, log the link
  if (process.env.NODE_ENV === 'development') {
    console.log('\n🔗 Magic Link:', magicLink);
    console.log('Token:', token, '\n');
  }
  
  // Send email
  await sendEmail({
    to: email,
    subject: 'Sign in to ForUs 💕',
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
        <h1 style="color: #d64080; text-align: center; font-size: 28px;">Welcome to ForUs 💕</h1>
        <p style="color: #555; font-size: 16px; line-height: 1.6; text-align: center;">
          Click the button below to sign in to your private space:
        </p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${magicLink}" 
             style="background: linear-gradient(135deg, #d64080, #a855f7); 
                    color: white; 
                    padding: 14px 40px; 
                    font-size: 16px; 
                    border-radius: 30px; 
                    text-decoration: none;
                    display: inline-block;">
            Sign In Securely
          </a>
        </div>
        <p style="color: #888; font-size: 13px; text-align: center;">
          This link expires in 15 minutes. If you didn't request this, you can safely ignore this email.
        </p>
      </div>
    `
  });
  
  return token;
};
