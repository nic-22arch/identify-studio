/** Mirrors app.models.notification.Notification (src/backend). */
export interface Notification {
  id: string;
  event_type: string;
  message: string;
  created_at: string;
  read_at: string | null;
}
