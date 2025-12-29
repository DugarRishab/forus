import webpush from 'web-push';
import { PushSubscription, User } from '../models/index.js';
import { sendNotificationEmail } from './emailService.js';

// Send push notification to a user
export const sendPushToUser = async (userId, payload) => {
  const subscriptions = await PushSubscription.find({ 
    userId, 
    active: true 
  });
  
  if (subscriptions.length === 0) {
    console.log(`No active push subscriptions for user ${userId}`);
    return { sent: 0, failed: 0 };
  }
  
  const payloadStr = JSON.stringify(payload);
  let sent = 0;
  let failed = 0;
  
  for (const subscription of subscriptions) {
    try {
      await webpush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: {
            p256dh: subscription.keys.p256dh,
            auth: subscription.keys.auth
          }
        },
        payloadStr
      );
      sent++;
    } catch (error) {
      console.error('Push notification failed:', error.message);
      failed++;
      
      // If subscription is no longer valid, mark as inactive
      if (error.statusCode === 404 || error.statusCode === 410) {
        subscription.active = false;
        await subscription.save();
      }
    }
  }
  
  return { sent, failed };
};

// Send notification (push + email fallback)
export const sendNotification = async (userId, { title, body, icon, url, data }) => {
  const user = await User.findById(userId);
  if (!user) return;
  
  const payload = {
    title,
    body,
    icon: icon || '/icons/icon-192x192.png',
    badge: '/icons/badge-72x72.png',
    url: url || '/',
    data: data || {},
    timestamp: Date.now()
  };
  
  // Try push first
  const pushResult = await sendPushToUser(userId, payload);
  
  // If push failed or no subscriptions, try email
  if (pushResult.sent === 0 && user.settings?.emailNotifications) {
    await sendNotificationEmail(user, title, body);
  }
  
  return pushResult;
};

// Send notification to user's partner
export const notifyPartner = async (userId, notification) => {
  const user = await User.findById(userId).populate('partnerId');
  
  if (!user?.partnerId) {
    console.log('No partner found for user');
    return;
  }
  
  return sendNotification(user.partnerId._id, notification);
};

// Subscribe to push notifications
export const subscribePush = async (userId, subscription, userAgent = '') => {
  // Check if already exists
  const existing = await PushSubscription.findOne({ 
    endpoint: subscription.endpoint 
  });
  
  if (existing) {
    existing.userId = userId;
    existing.keys = subscription.keys;
    existing.userAgent = userAgent;
    existing.active = true;
    await existing.save();
    return existing;
  }
  
  return PushSubscription.create({
    userId,
    endpoint: subscription.endpoint,
    keys: subscription.keys,
    userAgent,
    active: true
  });
};

// Unsubscribe from push notifications
export const unsubscribePush = async (endpoint) => {
  return PushSubscription.findOneAndUpdate(
    { endpoint },
    { active: false }
  );
};
