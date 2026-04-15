import type { Response } from 'express';
import type { AuthRequest } from '../middleware/auth.middleware';
import { AppError } from '../middleware/error.middleware';
import { Notification } from '../models/notification.model';
import { User } from '../models/user.model';

export const getNotifications = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { isRead } = req.query;
    const filter: any = { user: req.user._id };

    if (isRead !== undefined) {
      filter.isRead = isRead === 'true';
    }

    const notifications = await Notification.find(filter)
      .sort({ createdAt: -1 })
      .limit(100);

    const unreadCount = await Notification.countDocuments({
      user: req.user._id,
      isRead: false,
    });

    res.status(200).json({ notifications, unreadCount });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
};

export const markAsRead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { notificationId } = req.params;

    const notification = await Notification.findById(notificationId);
    if (!notification) {
      throw new AppError('Notification not found', 404);
    }

    if (notification.user.toString() !== req.user._id.toString()) {
      throw new AppError('Unauthorized', 403);
    }

    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();

    res.status(200).json({ message: 'Notification marked as read' });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
    } else {
      res.status(500).json({ error: 'Failed to mark notification as read' });
    }
  }
};

export const markAllAsRead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await Notification.updateMany(
      { user: req.user._id, isRead: false },
      { isRead: true, readAt: new Date() }
    );

    res.status(200).json({ message: 'All notifications marked as read' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to mark notifications as read' });
  }
};

export const updateNotificationPreferences = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { email, push, sms, expoPushToken } = req.body;

    const updates: any = {};
    if (email !== undefined) updates['notificationPreferences.email'] = email;
    if (push !== undefined) updates['notificationPreferences.push'] = push;
    if (sms !== undefined) updates['notificationPreferences.sms'] = sms;
    if (expoPushToken) updates.expoPushToken = expoPushToken;

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true });

    res.status(200).json({
      message: 'Notification preferences updated',
      preferences: user?.notificationPreferences,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update notification preferences' });
  }
};
