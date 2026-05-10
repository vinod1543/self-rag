# Collaboration and Access Control

Status: Implemented
Type: Full-stack RBAC, bin sharing, notifications, and read-only session sharing
Date: 2026-05-07

## Overview

This feature adds role-based collaboration on top of the existing bin ownership model. A bin can now be owned, shared with specific users as editor or viewer, or marked public for authenticated viewer-level access. The backend remains the source of truth for all authorization checks; the frontend uses role information only to show or hide controls.

The implementation maps onto this repository's current structure:

- Backend routes live under `backend/app/api/v1/routes`.
- The bin model is `Bin`.
- The document/content model is `Item`.
- Chat sessions are `ChatSession`.

## Roles

| Role | Purpose |
| --- | --- |
| Owner | Created the bin and can manage metadata, delete, invite, revoke, toggle public access, upload, and chat. |
| Editor | Can upload content and chat against the bin. Cannot invite, revoke, delete, or toggle public access. |
| Viewer | Can chat against the bin only. Cannot upload or manage anything. |

Public bins derive viewer access from `bins.is_public`. No membership row is created for public access.

## Permission Matrix

| Action | Owner | Editor | Viewer | Public authenticated user |
| --- | --- | --- | --- | --- |
| View bin metadata | yes | yes | yes | yes |
| Chat against bin | yes | yes | yes | yes |
| Upload content | yes | yes | no | no |
| Delete content | yes | yes | no | no |
| Edit bin title/description | yes | no | no | no |
| Delete bin | yes | no | no | no |
| Toggle public/private | yes | no | no | no |
| Invite members | yes | no | no | no |
| View member list | yes | no | no | no |
| Revoke member access | yes | no | no | no |
| Share session read-only | yes | yes | no | no |

## Backend Code Map

| File | Purpose |
| --- | --- |
| `backend/app/models/bin_member.py` | Stores bin memberships and invite states. |
| `backend/app/models/notification.py` | Stores in-app notifications. |
| `backend/app/models/session_share.py` | Stores read-only session share tokens. |
| `backend/app/core/permissions.py` | Central permission resolver and role gates. |
| `backend/app/services/sharing_service.py` | Invite, revoke, public toggle, notifications, and session share business logic. |
| `backend/app/api/v1/routes/sharing.py` | Member and session-share API routes. |
| `backend/app/api/v1/routes/notifications.py` | Notification API routes. |
| `backend/app/api/v1/routes/bins.py` | Returns role metadata and enforces owner-only mutation/deletion. |
| `backend/app/api/v1/routes/ingestion.py` | Enforces editor-or-owner for uploads and text ingestion. |
| `backend/app/services/chat_service.py` | Enforces viewer-or-above access before chat retrieval. |

## Database Changes

Three migrations were added:

1. `20260507_0007_add_public_bins_and_session_revocation.py`
   - Adds `bins.is_public BOOLEAN NOT NULL DEFAULT FALSE`
   - Adds `chat_sessions.access_revoked BOOLEAN NOT NULL DEFAULT FALSE`

2. `20260507_0008_create_bin_members_table.py`
   - Creates `bin_members`
   - Adds enum values for roles: `owner`, `editor`, `viewer`
   - Adds enum values for statuses: `pending`, `active`, `declined`, `revoked`
   - Adds `uq_bin_members_active` partial unique index on `(bin_id, user_id)` where status is active

3. `20260507_0009_create_notifications_and_session_shares.py`
   - Creates `notifications`
   - Creates `session_shares`
   - Adds unique index `uq_session_shares_token`

## Permission Resolution

`get_bin_access()` resolves access in this order:

1. If `current_user.id == bin.user_id`, role is `owner`.
2. If an active `bin_members` row exists, role is that membership role.
3. If `bin.is_public == true`, role is `viewer`.
4. Otherwise the request fails with `ACCESS_DENIED`.

The route or service then calls:

- `require_owner()`
- `require_editor_or_above()`
- `require_viewer_or_above()`

## Invite Flow

Only owners can invite.

1. Owner submits an invite email and role.
2. Backend looks up the email through Clerk.
3. Backend maps the Clerk user to a local `users` row.
4. If the user already has an active or pending membership, the request fails with `INVITE_ALREADY_EXISTS`.
5. A pending `BinMember` row is created.
6. An `invite_received` notification is created for the invitee.
7. The invitee can accept or decline from notifications.

Invite states:

```text
pending -> active
pending -> declined
active  -> revoked
```

No ghost invites are stored. If Clerk does not know the email, the API returns `USER_NOT_FOUND`.

## Revocation Behavior

When an owner revokes a member:

- The active membership becomes `revoked`.
- `revoked_at` is set.
- Active sessions for that user using the bin are marked `access_revoked`.
- An `access_revoked` notification is created.

Existing session history stays readable. The next message attempt is blocked with:

```json
{
  "error": "ACCESS_REVOKED",
  "detail": "Your access to bins in this session has been revoked",
  "field": null
}
```

## Public Bins

Public does not mean anonymous. The standard Clerk JWT requirement remains in place for bin listing, metadata, upload, and chat routes.

Public access grants viewer-level permissions only:

- Can view bin metadata
- Can chat against the bin
- Cannot upload
- Cannot invite
- Cannot view members
- Cannot toggle public/private

## Session Sharing

Owners and editors can create read-only session share links for sessions they own and whose selected bins they can edit.

Endpoint:

```text
POST /api/v1/sessions/{session_id}/share
GET  /api/v1/shared/{token}
```

The shared route returns the session and messages for read-only display. It does not allow message creation.

## Notifications

Notification types:

- `invite_received`
- `invite_accepted`
- `access_revoked`
- `bin_deleted`

Routes:

```text
GET   /api/v1/notifications
PATCH /api/v1/notifications/{id}/read
PATCH /api/v1/notifications/read-all
```

Notifications persist independently from bins, so a deleted shared bin can still produce a visible explanation.

## Frontend Changes

Added:

- `frontend/src/hooks/useSharing.ts`
- `frontend/src/components/sharing/ShareModal.tsx`
- `frontend/src/components/sharing/MemberRoleBadge.tsx`
- `frontend/src/components/sharing/InviteNotificationBanner.tsx`
- `frontend/src/components/notifications/NotificationPanel.tsx`
- `frontend/src/pages/SharedSessionPage.tsx`

Updated:

- Bin cards show role, shared badge, public badge, member count, and owner-only Share action.
- Upload UI is hidden for viewers.
- The Share modal supports invites, member revoke actions, and public toggle.
- The top bar shows a notification panel with mark-read actions.
- Chat disables input when `ACCESS_REVOKED` is returned or `session.access_revoked` is true.
- `/shared/:token` shows a read-only session view.

## Error Contract

All new RBAC errors use:

```json
{
  "error": "ERROR_CODE",
  "detail": "Human readable message",
  "field": null
}
```

Important codes:

| Code | HTTP | Meaning |
| --- | --- | --- |
| `INVITE_NOT_OWNER` | 403 | Only the bin owner can invite members. |
| `USER_NOT_FOUND` | 404 | No account found with that email. |
| `INVITE_ALREADY_EXISTS` | 409 | User already has access or a pending invite. |
| `INVITE_NOT_PENDING` | 422 | Invite was already accepted or declined. |
| `MEMBERSHIP_NOT_FOUND` | 404 | No active membership found. |
| `ACCESS_DENIED` | 403 | Role is insufficient. |
| `ACCESS_REVOKED` | 403 | Access was revoked mid-session. |
| `SESSION_SHARE_INVALID` | 404 | Share link is invalid or expired. |
| `BIN_NOT_FOUND` | 404 | Bin does not exist. |

## Verification

Apply migrations:

```bash
make db-upgrade
```

Run backend tests:

```bash
make test
```

Run frontend build:

```bash
cd frontend
pnpm build
```

## Known Scope Boundaries

- Ownership transfer is not implemented.
- Editors cannot invite.
- No anonymous public-bin access.
- No email notifications.
- No ghost invites for unregistered emails.
- Public bin discovery is not implemented.
- Shared sessions are read-only.
