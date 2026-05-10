import { useAcceptInvite, useDeclineInvite, useNotifications } from "@/hooks/useSharing";

export function InviteNotificationBanner() {
  const notifications = useNotifications();
  const acceptInvite = useAcceptInvite();
  const declineInvite = useDeclineInvite();

  const invites = (notifications.data ?? []).filter(
    (item) => item.type === "invite_received" && !item.read && typeof item.metadata?.bin_id === "string",
  );

  if (!invites.length) {
    return null;
  }

  return (
    <section className="invite-banner">
      {invites.map((notification) => {
        const binId = String(notification.metadata?.bin_id);
        const membershipId = String(notification.metadata?.membership_id ?? "");
        return (
          <article key={notification.id}>
            <div>
              <strong>{notification.title}</strong>
              <p>{notification.message}</p>
            </div>
            {membershipId ? (
              <div className="invite-actions">
                <button type="button" onClick={() => acceptInvite.mutate({ binId, membershipId })}>
                  Accept
                </button>
                <button type="button" onClick={() => declineInvite.mutate({ binId, membershipId })}>
                  Decline
                </button>
              </div>
            ) : null}
          </article>
        );
      })}
    </section>
  );
}
