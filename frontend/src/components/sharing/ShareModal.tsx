import { type FormEvent, useState } from "react";

import { useInviteMember, useMembers, useRevokeAccess, useTogglePublic } from "@/hooks/useSharing";
import type { BinRecord } from "@/types/chat";
import { MemberRoleBadge } from "./MemberRoleBadge";

type ShareModalProps = {
  bin: BinRecord;
  onClose: () => void;
};

export function ShareModal({ bin, onClose }: ShareModalProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"editor" | "viewer">("viewer");
  const members = useMembers(bin.id, bin.current_user_role === "owner");
  const inviteMember = useInviteMember(bin.id);
  const revokeAccess = useRevokeAccess(bin.id);
  const togglePublic = useTogglePublic(bin.id);

  const onInvite = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const inviteeEmail = email.trim();
    if (!inviteeEmail) {
      return;
    }
    await inviteMember.mutateAsync({ invitee_email: inviteeEmail, role });
    setEmail("");
    setRole("viewer");
  };

  const publicUrl = `${window.location.origin}/chat`;

  return (
    <div className="modal-backdrop" role="presentation">
      <section className="share-modal" role="dialog" aria-modal="true" aria-labelledby="share-modal-title">
        <header className="share-modal-header">
          <div>
            <h3 id="share-modal-title">Share {bin.title}</h3>
            <p>Owners can invite collaborators and control public viewer access.</p>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close share modal">
            x
          </button>
        </header>

        <form className="share-invite-form" onSubmit={(event) => void onInvite(event)}>
          <label>
            <span>Email</span>
            <input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="person@example.com" />
          </label>
          <label>
            <span>Role</span>
            <select value={role} onChange={(event) => setRole(event.target.value as "editor" | "viewer")}>
              <option value="viewer">Viewer</option>
              <option value="editor">Editor</option>
            </select>
          </label>
          <button type="submit" className="bins-primary-button" disabled={inviteMember.isPending || !email.trim()}>
            {inviteMember.isPending ? "Sending..." : "Send invite"}
          </button>
        </form>
        {inviteMember.error ? <p className="bins-inline-error">{inviteMember.error.message}</p> : null}

        <div className="share-public-row">
          <div>
            <strong>Public bin</strong>
            <p>Any logged-in user can chat against this bin.</p>
          </div>
          <label className="switch-control">
            <input
              type="checkbox"
              checked={bin.is_public}
              onChange={(event) => togglePublic.mutate(event.target.checked)}
            />
            <span />
          </label>
        </div>
        {bin.is_public ? (
          <button type="button" className="secondary-button" onClick={() => void navigator.clipboard.writeText(publicUrl)}>
            Copy public chat link
          </button>
        ) : null}

        <div className="member-list">
          <h4>Members</h4>
          {members.data?.length ? (
            members.data.map((member) => (
              <article key={member.id} className="member-row">
                <div>
                  <strong>{member.user.email ?? "Member"}</strong>
                  <span>{member.status}</span>
                </div>
                <MemberRoleBadge role={member.role} />
                {member.status === "active" ? (
                  <button type="button" onClick={() => revokeAccess.mutate(member.user_id)}>
                    Revoke
                  </button>
                ) : null}
              </article>
            ))
          ) : (
            <p className="bin-panel-copy">No invited members yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}
