import express from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticate } from '../middleware/auth.js';
import { subscribePush, unsubscribePush, sendPushToUser } from '../services/pushService.js';

const router = express.Router();

// Subscribe to push notifications
router.post('/subscribe', authenticate, asyncHandler(async (req, res) => {
  const { subscription } = req.body;
  
  if (!subscription || !subscription.endpoint || !subscription.keys) {
    return res.status(400).json({ error: 'Invalid subscription object' });
  }
  
  await subscribePush(
    req.userId,
    subscription,
    req.headers['user-agent']
  );
  
  res.json({ success: true, message: 'Push subscription saved' });
}));

// Unsubscribe from push notifications
router.post('/unsubscribe', authenticate, asyncHandler(async (req, res) => {
  const { endpoint } = req.body;
  
  if (!endpoint) {
    return res.status(400).json({ error: 'Endpoint required' });
  }
  
  await unsubscribePush(endpoint);
  
  res.json({ success: true, message: 'Push subscription removed' });
}));

// Send test push notification (for testing)
router.post('/send', authenticate, asyncHandler(async (req, res) => {
  const { userId, title, body, url } = req.body;
  
  const targetUserId = userId || req.userId;
  
  const result = await sendPushToUser(targetUserId, {
    title: title || 'Test Notification',
    body: body || 'This is a test push notification 💕',
    icon: '/icons/icon-192x192.png',
    url: url || '/'
  });
  
  res.json({ 
    success: true, 
    ...result 
  });
}));

// Get VAPID public key
router.get('/vapid-key', (req, res) => {
  const vapidPublicKey = process.env.VAPID_PUBLIC_KEY;
  
  if (!vapidPublicKey) {
    return res.status(500).json({ error: 'VAPID keys not configured' });
  }
  
  res.json({ publicKey: vapidPublicKey });
});

export default router;
