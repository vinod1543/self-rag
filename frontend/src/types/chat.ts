export type RetrievalMode = "grounded" | "parametric";

export type BinRecord = {
  id: string;
  user_id: string;
  title: string;
  description?: string | null;
  vector_namespace: string;
  documents_count?: number;
  is_public: boolean;
  current_user_role?: "owner" | "editor" | "viewer" | null;
  member_count?: number;
  created_at?: string;
};

export type IngestionStatus = "queued" | "running" | "succeeded" | "failed";

export type BinItemRecord = {
  id: string;
  bin_id: string;
  source_name: string;
  source_type: "upload" | "text";
  file_size_bytes: number | null;
  mime_type: string | null;
  page_count: number | null;
  ingest_status: IngestionStatus;
  created_at: string;
};

export type IngestionAcceptedResponse = {
  job_id: string;
  item_id: string;
  bin_id: string;
  status: IngestionStatus;
  attempt_count: number;
  max_attempts: number;
};

export type IngestionStatusResponse = {
  job_id: string;
  item_id: string | null;
  bin_id: string;
  status: IngestionStatus;
  content_hash: string | null;
  attempt_count: number;
  max_attempts: number;
  last_error: string | null;
  queued_at: string;
  started_at: string | null;
  completed_at: string | null;
  updated_at: string;
};

export type BinMemberRecord = {
  id: string;
  bin_id: string;
  user_id: string;
  role: "owner" | "editor" | "viewer";
  status: "pending" | "active" | "declined" | "revoked";
  created_at: string;
  accepted_at: string | null;
  user: {
    id: string;
    email: string | null;
    name: string | null;
  };
  invited_by: {
    id: string;
    email: string | null;
    name: string | null;
  } | null;
};

export type NotificationRecord = {
  id: string;
  user_id: string;
  type: "bin_deleted" | "access_revoked" | "invite_received" | "invite_accepted";
  title: string;
  message: string;
  read: boolean;
  metadata: Record<string, unknown> | null;
  created_at: string;
};

export type SessionShareRecord = {
  id: string;
  session_id: string;
  share_token: string;
  is_active: boolean;
  created_at: string;
  expires_at: string | null;
  share_url: string;
};

export type UploadLimitsResponse = {
  max_file_size_bytes: number;
  max_file_size_mb: number;
  max_files_per_bin: number;
  max_storage_bytes: number;
  max_storage_mb: number;
  max_pdf_pages: number;
  max_filename_length: number;
  allowed_extensions: string[];
  allowed_mime_types: string[];
};

export type Citation = {
  item_name: string;
  chunk_excerpt: string;
  bin_title: string;
  chunk_id: string;
  score?: number | null;
};

export type ThinkingStatus = "started" | "completed" | "failed" | "skipped";

export type ThinkingStep = {
  step_id: string;
  node_name: string;
  label: string;
  status: ThinkingStatus;
  detail: string;
  attempt: number;
  provider?: string | null;
  model?: string | null;
  ts?: string;
};

export type SessionRecord = {
  id: string;
  user_id: string;
  title: string;
  initial_bin_ids: string[];
  last_active_bin_ids: string[];
  created_at?: string;
  access_revoked?: boolean;
};

export type MessageRecord = {
  id: string;
  session_id: string;
  user_id: string;
  role: "user" | "assistant";
  content: string;
  bin_ids_used: string[];
  retrieval_mode: RetrievalMode | null;
  citations: Citation[] | Record<string, unknown>;
  provider_metadata: Record<string, unknown>;
  prompt_versions: Record<string, string>;
};

export type StreamDonePayload = {
  message_id: string;
  session_id: string;
  content: string;
  retrieval_mode: RetrievalMode;
  citations: Citation[];
  bin_ids_used: string[];
  provider_metadata: Record<string, unknown>;
  prompt_versions: Record<string, string>;
};

export type StreamErrorPayload = {
  code: string;
  message: string;
  details?: Record<string, unknown>;
};

export type StreamThinkingPayload = ThinkingStep;

export type StreamEnvelope<T = Record<string, unknown>> = {
  id: string;
  event: string;
  data: T;
  ts: string;
};

export type StreamEventName = "thinking" | "token" | "citations" | "done" | "heartbeat" | "error";

export type SessionListItem = {
  id: string;
  title: string;
  lastMessageAt: string | null;
  messageCount: number;
};
