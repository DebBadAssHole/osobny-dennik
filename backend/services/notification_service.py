from __future__ import annotations

from models.reminder import Reminder


class NotificationService:
    def send_reminder_notification(self, reminder: Reminder):
        print(
            f"[NOTIFICATION] Reminder for entry {reminder.entry_id} at {reminder.reminder_at}"
        )

