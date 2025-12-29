import webpush from 'web-push';

export const configureWebPush = () => {
  const vapidPublicKey = process.env.VAPID_PUBLIC_KEY;
  const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;
  const vapidEmail = process.env.VAPID_EMAIL || 'mailto:admin@forus.app';
  
  if (!vapidPublicKey || !vapidPrivateKey) {
    console.warn('⚠️  VAPID keys not configured. Push notifications will not work.');
    console.warn('   Generate keys with: npx web-push generate-vapid-keys');
    return;
  }
  
  webpush.setVapidDetails(vapidEmail, vapidPublicKey, vapidPrivateKey);
  console.log('✅ Web Push configured');
};

export { webpush };
