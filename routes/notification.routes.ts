import { Router } from 'express';
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  updateNotificationPreferences,
} from '../controllers/notification.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/', getNotifications);
router.patch('/:notificationId/read', markAsRead);
router.patch('/read-all', markAllAsRead);
router.put('/preferences', updateNotificationPreferences);

export default router;
