import { useState } from "react";

import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from "@/hooks/useSharing";

export function NotificationPanel() {
  const [open, setOpen] = useState(false);
  const notifications = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const items = notifications.data ?? [];
  const unreadCount = items.filter((item) => !item.read).length;

  return (
    <div className="notification-shell">
      <button type="button" className="notification-button" onClick={() => setOpen((value) => !value)} aria-label="Notifications">
        Bell
        {unreadCount ? <span>{unreadCount > 99 ? "99+" : unreadCount}</span> : null}
      </button>
      {open ? (
        <section className="notification-panel">
          <header>
            <h3>Notifications</h3>
            <button type="button" onClick={() => markAllRead.mutate()} disabled={!unreadCount}>
              Mark all read
            </button>
          </header>
          {items.length ? (
            items.slice(0, 10).map((item) => (
              <article key={item.id} className={item.read ? "is-read" : ""}>
                <strong>{item.title}</strong>
                <p>{item.message}</p>
                {!item.read ? (
                  <button type="button" onClick={() => markRead.mutate(item.id)}>
                    Mark read
                  </button>
                ) : null}
              </article>
            ))
          ) : (
            <p>No notifications.</p>
          )}
        </section>
      ) : null}
    </div>
  );
}
