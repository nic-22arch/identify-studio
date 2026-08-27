import { EmptyState } from "../components/EmptyState";
import { listMyNotifications, markAllRead, markRead } from "../api/notifications";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../hooks/useAuth";

export function NotificationsPage() {
  const { token } = useAuth();
  const { data, error, isLoading, reload } = useAsync(
    () => listMyNotifications(token as string),
    [token],
  );

  const handleMarkRead = async (notificationId: string) => {
    await markRead(token as string, notificationId);
    reload();
  };

  const handleMarkAllRead = async () => {
    await markAllRead(token as string);
    reload();
  };

  const hasUnread = (data ?? []).some((n) => !n.read_at);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <h1 className="page-title" style={{ margin: 0 }}>
          Notifications
        </h1>
        {hasUnread && (
          <button className="btn btn-secondary" type="button" onClick={handleMarkAllRead}>
            Mark all read
          </button>
        )}
      </div>

      {isLoading && <div className="empty-state">Loading notifications...</div>}
      {error && <div className="error-text">{error}</div>}
      {data && data.length === 0 && (
        <EmptyState title="No notifications yet" body="You'll see updates here as they come in." />
      )}

      {data && data.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Message</th>
              <th>Received</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data.map((notification) => (
              <tr key={notification.id}>
                <td style={{ fontWeight: notification.read_at ? 400 : 700 }}>
                  {notification.message}
                </td>
                <td>{new Date(notification.created_at).toLocaleString()}</td>
                <td>
                  {!notification.read_at && (
                    <button
                      className="btn btn-secondary"
                      type="button"
                      onClick={() => handleMarkRead(notification.id)}
                    >
                      Mark read
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
