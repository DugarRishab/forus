import { User } from '../models/index.js';

// Update user streak
export const updateStreak = async (userId) => {
  const user = await User.findById(userId);
  if (!user) return null;
  
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const lastCheckin = user.lastCheckin ? new Date(user.lastCheckin) : null;
  
  if (lastCheckin) {
    const lastCheckinDay = new Date(
      lastCheckin.getFullYear(), 
      lastCheckin.getMonth(), 
      lastCheckin.getDate()
    );
    
    const diffDays = Math.floor((today - lastCheckinDay) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      // Same day, no change
      return user.streak;
    } else if (diffDays === 1) {
      // Consecutive day, increment streak
      user.streak.current += 1;
      if (user.streak.current > user.streak.longest) {
        user.streak.longest = user.streak.current;
      }
    } else {
      // Streak broken
      user.streak.current = 1;
    }
  } else {
    // First check-in ever
    user.streak.current = 1;
    user.streak.longest = 1;
  }
  
  user.lastCheckin = now;
  await user.save();
  
  return user.streak;
};

// Get shared streak (minimum of both users)
export const getSharedStreak = async (userId) => {
  const user = await User.findById(userId).populate('partnerId');
  
  if (!user || !user.partnerId) {
    return {
      current: user?.streak?.current || 0,
      longest: user?.streak?.longest || 0,
      isShared: false
    };
  }
  
  const sharedCurrent = Math.min(
    user.streak.current || 0,
    user.partnerId.streak?.current || 0
  );
  
  const sharedLongest = Math.min(
    user.streak.longest || 0,
    user.partnerId.streak?.longest || 0
  );
  
  return {
    current: sharedCurrent,
    longest: sharedLongest,
    individual: {
      you: user.streak,
      partner: user.partnerId.streak
    },
    isShared: true
  };
};

// Check if user checked in today
export const hasCheckedInToday = async (userId) => {
  const user = await User.findById(userId);
  if (!user?.lastCheckin) return false;
  
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const lastCheckin = new Date(user.lastCheckin);
  const lastCheckinDay = new Date(
    lastCheckin.getFullYear(), 
    lastCheckin.getMonth(), 
    lastCheckin.getDate()
  );
  
  return today.getTime() === lastCheckinDay.getTime();
};
