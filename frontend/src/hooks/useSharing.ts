import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import type { BinMemberRecord, NotificationRecord, SessionShareRecord } from "@/types/chat";

export function useMembers(binId: string | null | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ["bin-members", binId],
    enabled: Boolean(binId) && enabled,
    queryFn: () => apiFetch<BinMemberRecord[]>(`/api/v1/bins/${binId}/members`),
  });
}

export function useInviteMember(binId: string | null | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { invitee_email: string; role: "editor" | "viewer" }) =>
      apiFetch<BinMemberRecord>(`/api/v1/bins/${binId}/members`, {
        method: "POST",
        body: payload,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["bin-members", binId] });
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useRevokeAccess(binId: string | null | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) =>
      apiFetch<void>(`/api/v1/bins/${binId}/members/${userId}`, {
        method: "DELETE",
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["bin-members", binId] });
    },
  });
}

export function useTogglePublic(binId: string | null | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (is_public: boolean) =>
      apiFetch<{ id: string; is_public: boolean }>(`/api/v1/bins/${binId}/members/public`, {
        method: "PATCH",
        body: { is_public },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["bins"] });
    },
  });
}

export function useAcceptInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ binId, membershipId }: { binId: string; membershipId: string }) =>
      apiFetch<BinMemberRecord>(`/api/v1/bins/${binId}/members/invites/${membershipId}/accept`, {
        method: "PATCH",
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
      await queryClient.invalidateQueries({ queryKey: ["bins"] });
    },
  });
}

export function useDeclineInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ binId, membershipId }: { binId: string; membershipId: string }) =>
      apiFetch<BinMemberRecord>(`/api/v1/bins/${binId}/members/invites/${membershipId}/decline`, {
        method: "PATCH",
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useCreateSessionShare() {
  return useMutation({
    mutationFn: (sessionId: string) =>
      apiFetch<SessionShareRecord>(`/api/v1/sessions/${sessionId}/share`, {
        method: "POST",
      }),
  });
}

export function useNotifications() {
  return useQuery({
    queryKey: ["notifications"],
    queryFn: () => apiFetch<NotificationRecord[]>("/api/v1/notifications"),
    refetchInterval: 30000,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (notificationId: string) =>
      apiFetch<NotificationRecord>(`/api/v1/notifications/${notificationId}/read`, {
        method: "PATCH",
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<void>("/api/v1/notifications/read-all", {
        method: "PATCH",
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}
