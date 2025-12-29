import cron from 'node-cron';
import { Event } from '../models/index.js';
import { sendNotification } from './pushService.js';

let schedulerRunning = false;

// Check for due reminders and send notifications
const checkReminders = async () => {
  const now = new Date();
  
  // Find events with reminders due
  const dueEvents = await Event.find({
    remindAt: { $lte: now },
    reminderSent: false
  }).populate('createdBy');
  
  for (const event of dueEvents) {
    try {
      // Send notification to creator
      await sendNotification(event.createdBy._id, {
        title: `⏰ Reminder: ${event.title}`,
        body: event.description || 'Your event is coming up!',
        icon: event.emoji || '📅',
        url: `/calendar/${event._id}`,
        data: { type: 'event_reminder', eventId: event._id.toString() }
      });
      
      // If partner exists, notify them too
      if (event.createdBy.partnerId) {
        await sendNotification(event.createdBy.partnerId, {
          title: `⏰ Reminder: ${event.title}`,
          body: event.description || 'Shared event coming up!',
          icon: event.emoji || '📅',
          url: `/calendar/${event._id}`,
          data: { type: 'event_reminder', eventId: event._id.toString() }
        });
      }
      
      // Mark as sent
      event.reminderSent = true;
      await event.save();
      
      console.log(`✅ Reminder sent for event: ${event.title}`);
    } catch (error) {
      console.error(`Failed to send reminder for event ${event._id}:`, error);
    }
  }
};

// Start the reminder scheduler
export const startReminderScheduler = () => {
  if (schedulerRunning) return;
  
  // Run every minute
  cron.schedule('* * * * *', async () => {
    try {
      await checkReminders();
    } catch (error) {
      console.error('Reminder scheduler error:', error);
    }
  });
  
  schedulerRunning = true;
  console.log('📅 Reminder scheduler started');
};

// Schedule a specific reminder (for testing or ad-hoc)
export const scheduleReminder = async (eventId, remindAt) => {
  await Event.findByIdAndUpdate(eventId, {
    remindAt,
    reminderSent: false
  });
};

// Cancel a reminder
export const cancelReminder = async (eventId) => {
  await Event.findByIdAndUpdate(eventId, {
    remindAt: null,
    reminderSent: true
  });
};
