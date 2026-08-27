import { useEffect, useState } from "react";

import { listMyNotifications } from "../api/notifications";
import { useAuth } from "./useAuth";

export function useUnreadNotificationCount(): number {
  const { token } = useAuth();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    listMyNotifications(token)
      .then((notifications) => {
        if (cancelled) return;
        setCount(notifications.filter((n) => !n.read_at).length);
      })
      .catch(() => {
        // Best-effort — an unread badge that fails to load just stays at 0.
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  return count;
}
