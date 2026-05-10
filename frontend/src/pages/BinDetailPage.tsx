import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  HardDrive,
  Loader2,
  MoreVertical,
  Settings,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

import { useBin, useBinItems, useDeleteBin, useUpdateBin, useUploadBinFile, useUploadLimits } from "@/hooks/useChat";
import { useInviteMember, useMembers, useRevokeAccess, useTogglePublic } from "@/hooks/useSharing";
import type { BinItemRecord, BinMemberRecord, IngestionStatus } from "@/types/chat";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

function formatBytes(value: number | null | undefined): string {
  if (!value) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let size = value;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }
  return `${size.toFixed(size >= 10 || unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

function formatDate(value?: string): string {
  if (!value) return "Just now";
  return new Date(value).toLocaleDateString();
}

function statusLabel(status: IngestionStatus): "Indexed" | "Processing" | "Failed" {
  if (status === "succeeded") return "Indexed";
  if (status === "failed") return "Failed";
  return "Processing";
}

function statusBadge(status: IngestionStatus) {
  const label = statusLabel(status);
  if (label === "Indexed") {
    return (
      <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 bg-green-500/10 text-green-700 rounded-md">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span className="text-xs font-medium">Indexed</span>
      </div>
    );
  }
  if (label === "Failed") {
    return (
      <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 bg-red-500/10 text-red-700 rounded-md">
        <AlertCircle className="w-3.5 h-3.5" />
        <span className="text-xs font-medium">Failed</span>
      </div>
    );
  }
  return (
    <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 bg-brand-clay/10 text-brand-clay rounded-md">
      <div className="w-3 h-3 border-2 border-brand-clay/30 border-t-brand-clay rounded-full animate-spin" />
      <span className="text-xs font-medium">Processing</span>
    </div>
  );
}

function itemIcon(item: BinItemRecord) {
  const name = item.source_name.toLowerCase();
  if (name.endsWith(".pdf") || item.mime_type?.includes("pdf")) {
    return <FileText className="w-5 h-5" />;
  }
  return <HardDrive className="w-5 h-5" />;
}

type BinIngestionHeaderState = "loading" | "ready" | "indexing" | "issues";

function binIngestionHeaderState(
  items: BinItemRecord[] | undefined,
  itemsLoading: boolean,
  binLoading: boolean,
): BinIngestionHeaderState {
  if (binLoading || itemsLoading || items === undefined) return "loading";
  const hasFailed = items.some((item) => item.ingest_status === "failed");
  const hasPending = items.some(
    (item) => item.ingest_status === "queued" || item.ingest_status === "running",
  );
  if (hasFailed) return "issues";
  if (hasPending) return "indexing";
  return "ready";
}

function BinIngestionHeaderBadge({ state }: { state: BinIngestionHeaderState }) {
  if (state === "loading") {
    return (
      <div className="px-2 py-0.5 rounded text-[10px] uppercase font-ibm-plex tracking-wider font-semibold bg-brand-charcoal/5 text-brand-charcoal/40 border border-brand-charcoal/10">
        …
      </div>
    );
  }
  if (state === "issues") {
    return (
      <div className="px-2 py-0.5 rounded text-[10px] uppercase font-ibm-plex tracking-wider font-semibold bg-red-500/10 text-red-700 border border-red-500/15 flex items-center gap-1">
        <AlertCircle className="w-3 h-3" />
        Issues
      </div>
    );
  }
  if (state === "indexing") {
    return (
      <div className="px-2 py-0.5 rounded text-[10px] uppercase font-ibm-plex tracking-wider font-semibold bg-brand-clay/10 text-brand-clay border border-brand-clay/15 flex items-center gap-1.5">
        <div className="w-3 h-3 border-2 border-brand-clay/30 border-t-brand-clay rounded-full animate-spin" />
        Indexing
      </div>
    );
  }
  return (
    <div className="px-2 py-0.5 rounded text-[10px] uppercase font-ibm-plex tracking-wider font-semibold bg-brand-moss/10 text-brand-moss border border-brand-moss/10">
      Ready
    </div>
  );
}

export function BinDetailPage() {
  const { binId } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("content");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"editor" | "viewer">("viewer");
  const [titleDraft, setTitleDraft] = useState("");
  const [descriptionDraft, setDescriptionDraft] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const { data: bin, isLoading: binLoading, isError: binError } = useBin(binId);
  const { data: items, isLoading: itemsLoading } = useBinItems(binId);
  const { data: limits } = useUploadLimits();
  const uploadMutation = useUploadBinFile();
  const deleteBinMutation = useDeleteBin();
  const updateBinMutation = useUpdateBin(binId);
  const membersEnabled = activeTab === "members";
  const { data: members, isLoading: membersLoading, isError: membersError } = useMembers(binId, membersEnabled);
  const inviteMemberMutation = useInviteMember(binId);
  const revokeAccessMutation = useRevokeAccess(binId);
  const togglePublicMutation = useTogglePublic(binId);

  const totalSize = useMemo(
    () => items?.reduce((acc, item) => acc + (item.file_size_bytes ?? 0), 0) ?? 0,
    [items],
  );

  const ingestionHeaderState = useMemo(
    () => binIngestionHeaderState(items, itemsLoading, binLoading),
    [items, itemsLoading, binLoading],
  );

  useEffect(() => {
    if (!bin) return;
    setTitleDraft(bin.title ?? "");
    setDescriptionDraft(bin.description ?? "");
  }, [bin?.id]);

  const handlePickFiles = () => {
    if (!binId || uploadMutation.isPending) return;
    fileInputRef.current?.click();
  };

  const handleFilesSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!binId) return;
    const files = Array.from(event.target.files ?? []);
    files.forEach((file) => uploadMutation.mutate({ binId, file }));
    event.target.value = "";
  };

  const handleDeleteBin = () => {
    if (!binId || deleteBinMutation.isPending) return;
    const label = bin?.title ?? "this bin";
    if (!window.confirm(`Delete ${label}? This cannot be undone.`)) return;
    deleteBinMutation.mutate(binId, {
      onSuccess: () => navigate("/app/bins"),
    });
  };

  const handleInviteMember = (event: React.FormEvent) => {
    event.preventDefault();
    if (!binId || bin?.current_user_role !== "owner") return;
    const email = inviteEmail.trim();
    if (!email || inviteMemberMutation.isPending) return;
    inviteMemberMutation.mutate(
      { invitee_email: email, role: inviteRole },
      {
        onSuccess: () => setInviteEmail(""),
      },
    );
  };

  const handleTogglePublic = () => {
    if (bin?.current_user_role !== "owner" || togglePublicMutation.isPending) return;
    togglePublicMutation.mutate(!bin?.is_public);
  };

  const handleRevoke = (member: BinMemberRecord) => {
    if (!binId || bin?.current_user_role !== "owner") return;
    if (member.user_id === bin.user_id) return;
    if (!window.confirm(`Remove ${member.user?.email || "member"} from this bin?`)) return;
    revokeAccessMutation.mutate(member.user_id);
  };

  const handleSaveSettings = (event: React.FormEvent) => {
    event.preventDefault();
    if (!binId || bin?.current_user_role !== "owner") return;
    if (!titleDraft.trim() || updateBinMutation.isPending) return;
    updateBinMutation.mutate({
      title: titleDraft.trim(),
      description: descriptionDraft.trim() ? descriptionDraft.trim() : null,
    });
  };

  return (
    <div className="max-w-5xl mx-auto py-8">
      {/* Top Nav */}
      <div className="mb-8 flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <Link
            to="/app/bins"
            className="p-2 rounded-full hover:bg-brand-charcoal/5 text-brand-charcoal/60 hover:text-brand-charcoal transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="font-plus-jakarta text-2xl font-bold text-brand-charcoal tracking-tight">
              {binLoading ? "Loading..." : bin?.title ?? "Bin"}
            </h1>
            <BinIngestionHeaderBadge state={ingestionHeaderState} />
          </div>
          <p className="font-outfit text-sm text-brand-charcoal/60">
            {binLoading ? "" : bin?.description || "No description."} • Created {formatDate(bin?.created_at)}
          </p>
          {binError && (
            <p className="mt-2 text-xs font-ibm-plex text-red-600">Unable to load this bin.</p>
          )}
          </div>
        </div>
        {bin?.current_user_role === "owner" && (
          <button
            onClick={handleDeleteBin}
            disabled={deleteBinMutation.isPending}
            className="px-4 py-2 rounded-full text-sm font-medium text-red-600 border border-red-200 bg-red-50/60 hover:bg-red-50 transition-colors flex items-center gap-2 disabled:opacity-60"
          >
            <Trash2 className="w-4 h-4" />
            {deleteBinMutation.isPending ? "Deleting..." : "Delete Bin"}
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-6 border-b border-brand-charcoal/5 mb-8">
        {[
          { id: "content", label: "Content", icon: FileText },
          { id: "members", label: "Members", icon: Users },
          { id: "settings", label: "Settings", icon: Settings },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex items-center gap-2 pb-4 pt-2 px-1 text-sm font-medium transition-all relative",
              activeTab === tab.id ? "text-brand-charcoal" : "text-brand-charcoal/40 hover:text-brand-charcoal/70",
            )}
          >
            <tab.icon className="w-4 h-4" />
            <span>{tab.label}</span>
            {activeTab === tab.id && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-moss rounded-t-full" />
            )}
          </button>
        ))}
      </div>

      {/* Tab Content: Content (Upload + List) */}
      {activeTab === "content" && (
        <div className="space-y-6">
          {/* Upload Zone */}
          <div
            className="bg-brand-cream/30 border border-brand-charcoal/10 border-dashed rounded-[2rem] p-10 flex flex-col items-center justify-center text-center transition-colors hover:bg-brand-cream/50 cursor-pointer group group-hover:border-brand-moss/30 shadow-sm relative overflow-hidden"
            onClick={handlePickFiles}
          >
            <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity" />

            <div className="w-16 h-16 bg-white border border-brand-charcoal/5 shadow-sm rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:-translate-y-1 group-hover:shadow-md text-brand-charcoal/80">
              <Upload className="w-6 h-6" />
            </div>

            <h3 className="font-plus-jakarta font-semibold text-lg text-brand-charcoal mb-2">
              Upload to {bin?.title ?? "this bin"}
            </h3>
            <p className="font-outfit text-sm text-brand-charcoal/50 max-w-sm mb-6">
              Drag and drop your PDFs, CSVs, or text documents here, or click to browse.
              {limits ? ` Max ${limits.max_file_size_mb}MB per file.` : ""}
            </p>

            <button
              className="bg-brand-moss text-white px-6 py-2.5 rounded-full text-sm font-medium tracking-wide shadow-md shadow-brand-moss/20 hover:scale-[1.03] transition-transform disabled:opacity-60"
              disabled={uploadMutation.isPending || !binId}
            >
              {uploadMutation.isPending ? "Uploading..." : "Select Files"}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              multiple
              onChange={handleFilesSelected}
            />
          </div>

          {/* Document List */}
          <div className="bg-white rounded-[2rem] border border-brand-charcoal/5 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-brand-charcoal/5 bg-brand-charcoal/[0.02] flex items-center justify-between">
              <h3 className="font-plus-jakarta font-semibold text-brand-charcoal">
                Indexed Documents ({items?.length ?? 0})
              </h3>
              <div className="text-xs font-ibm-plex text-brand-charcoal/50">Total Size: {formatBytes(totalSize)}</div>
            </div>

            <div className="divide-y divide-brand-charcoal/5">
              {itemsLoading && (
                <div className="p-6 text-sm text-brand-charcoal/50 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading documents...
                </div>
              )}

              {!itemsLoading && (!items || items.length === 0) && (
                <div className="p-6 text-sm text-brand-charcoal/50">No documents uploaded yet.</div>
              )}

              {items?.map((doc) => (
                <div key={doc.id} className="p-4 sm:p-6 flex items-center justify-between hover:bg-brand-cream/20 transition-colors group">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-brand-cream/50 flex items-center justify-center border border-brand-charcoal/5 text-brand-charcoal/60 shrink-0">
                      {itemIcon(doc)}
                    </div>
                    <div>
                      <p className="font-medium text-brand-charcoal text-sm mb-0.5 truncate max-w-[200px] sm:max-w-md">
                        {doc.source_name}
                      </p>
                      <p className="font-ibm-plex text-[10px] text-brand-charcoal/50 uppercase tracking-widest">
                        {formatBytes(doc.file_size_bytes)} • {formatDate(doc.created_at)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    {statusBadge(doc.ingest_status)}
                    <button className="p-2 text-brand-charcoal/40 hover:text-brand-charcoal hover:bg-brand-charcoal/5 rounded-lg opacity-0 group-hover:opacity-100 transition-all">
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mocking other tabs briefly */}
      {activeTab === "members" && (
        <div className="space-y-6">
          <div className="bg-white rounded-[2rem] border border-brand-charcoal/5 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-plus-jakarta font-semibold text-brand-charcoal">Access control</h3>
                <p className="text-xs text-brand-charcoal/50 font-ibm-plex">
                  {bin?.current_user_role === "owner"
                    ? "Invite editors or viewers to this bin."
                    : "You have read-only access to member controls."}
                </p>
              </div>
              <button
                onClick={handleTogglePublic}
                disabled={bin?.current_user_role !== "owner" || togglePublicMutation.isPending}
                className="px-3 py-1.5 rounded-full text-xs font-medium border border-brand-charcoal/10 text-brand-charcoal/70 hover:bg-brand-cream disabled:opacity-60"
              >
                {bin?.is_public ? "Public" : "Private"}
              </button>
            </div>

            <form onSubmit={handleInviteMember} className="flex flex-col md:flex-row gap-3">
              <input
                type="email"
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
                placeholder="Invite by email"
                className="flex-1 bg-white border border-brand-charcoal/10 rounded-xl px-4 py-2.5 font-outfit text-sm outline-none focus:border-brand-moss/50 focus:ring-1 focus:ring-brand-moss/30 transition-all"
                disabled={bin?.current_user_role !== "owner"}
              />
              <select
                value={inviteRole}
                onChange={(event) => setInviteRole(event.target.value as "editor" | "viewer")}
                className="bg-white border border-brand-charcoal/10 rounded-xl px-3 py-2.5 text-sm font-outfit text-brand-charcoal/70"
                disabled={bin?.current_user_role !== "owner"}
              >
                <option value="viewer">Viewer</option>
                <option value="editor">Editor</option>
              </select>
              <button
                type="submit"
                disabled={bin?.current_user_role !== "owner" || inviteMemberMutation.isPending}
                className="bg-brand-moss text-white px-5 py-2.5 rounded-full text-sm font-medium tracking-wide shadow-md shadow-brand-moss/20 hover:scale-[1.02] transition-transform disabled:opacity-60"
              >
                {inviteMemberMutation.isPending ? "Inviting..." : "Invite"}
              </button>
            </form>
          </div>

          <div className="bg-white rounded-[2rem] border border-brand-charcoal/5 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-brand-charcoal/5 bg-brand-charcoal/[0.02] flex items-center justify-between">
              <h3 className="font-plus-jakarta font-semibold text-brand-charcoal">Members</h3>
              <span className="text-xs font-ibm-plex text-brand-charcoal/50">{members?.length ?? 0} total</span>
            </div>

            <div className="divide-y divide-brand-charcoal/5">
              {membersLoading && (
                <div className="p-6 text-sm text-brand-charcoal/50 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading members...
                </div>
              )}

              {membersError && (
                <div className="p-6 text-sm text-red-600">Unable to load members.</div>
              )}

              {!membersLoading && !membersError && (!members || members.length === 0) && (
                <div className="p-6 text-sm text-brand-charcoal/50">No members yet.</div>
              )}

              {members?.map((member) => (
                <div key={member.id} className="p-4 sm:p-6 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-brand-charcoal">
                      {member.user?.name || member.user?.email || "Member"}
                    </p>
                    <p className="text-[11px] text-brand-charcoal/50 font-ibm-plex uppercase tracking-widest">
                      {member.role} • {member.status}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {member.user_id === bin?.user_id && (
                      <span className="text-[10px] font-ibm-plex uppercase tracking-widest text-brand-moss">Owner</span>
                    )}
                    {bin?.current_user_role === "owner" && member.user_id !== bin?.user_id && (
                      <button
                        onClick={() => handleRevoke(member)}
                        className="px-3 py-1.5 rounded-full text-xs font-medium border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                        disabled={revokeAccessMutation.isPending}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "settings" && (
        <div className="space-y-6">
          <div className="bg-white rounded-[2rem] border border-brand-charcoal/5 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-plus-jakarta font-semibold text-brand-charcoal">Bin configuration</h3>
                <p className="text-xs text-brand-charcoal/50 font-ibm-plex">
                  Update title and description, plus visibility settings.
                </p>
              </div>
              <button
                onClick={handleTogglePublic}
                disabled={bin?.current_user_role !== "owner" || togglePublicMutation.isPending}
                className="px-3 py-1.5 rounded-full text-xs font-medium border border-brand-charcoal/10 text-brand-charcoal/70 hover:bg-brand-cream disabled:opacity-60"
              >
                {bin?.is_public ? "Public" : "Private"}
              </button>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div>
                <label className="block text-[11px] font-ibm-plex uppercase tracking-widest text-brand-charcoal/50 mb-1.5">
                  Title
                </label>
                <input
                  type="text"
                  value={titleDraft}
                  onChange={(event) => setTitleDraft(event.target.value)}
                  className="w-full bg-white border border-brand-charcoal/10 rounded-xl px-4 py-2.5 font-outfit text-sm outline-none focus:border-brand-moss/50 focus:ring-1 focus:ring-brand-moss/30 transition-all"
                  disabled={bin?.current_user_role !== "owner"}
                />
              </div>
              <div>
                <label className="block text-[11px] font-ibm-plex uppercase tracking-widest text-brand-charcoal/50 mb-1.5">
                  Description
                </label>
                <textarea
                  value={descriptionDraft}
                  onChange={(event) => setDescriptionDraft(event.target.value)}
                  rows={3}
                  className="w-full bg-white border border-brand-charcoal/10 rounded-xl px-4 py-2.5 font-outfit text-sm outline-none focus:border-brand-moss/50 focus:ring-1 focus:ring-brand-moss/30 transition-all resize-none"
                  disabled={bin?.current_user_role !== "owner"}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-ibm-plex text-brand-charcoal/50">
                  {bin?.current_user_role === "owner" ? "You can edit this bin." : "Read-only access"}
                </span>
                <button
                  type="submit"
                  disabled={bin?.current_user_role !== "owner" || updateBinMutation.isPending}
                  className="bg-brand-moss text-white px-5 py-2.5 rounded-full text-sm font-medium tracking-wide shadow-md shadow-brand-moss/20 hover:scale-[1.02] transition-transform disabled:opacity-60"
                >
                  {updateBinMutation.isPending ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white rounded-[2rem] border border-brand-charcoal/5 shadow-sm p-6">
            <h3 className="font-plus-jakarta font-semibold text-brand-charcoal mb-2">Access details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div className="bg-brand-charcoal/[0.02] rounded-xl p-4">
                <p className="text-[10px] font-ibm-plex uppercase tracking-widest text-brand-charcoal/50 mb-1">Role</p>
                <p className="font-outfit text-brand-charcoal/70 capitalize">{bin?.current_user_role ?? "viewer"}</p>
              </div>
              <div className="bg-brand-charcoal/[0.02] rounded-xl p-4">
                <p className="text-[10px] font-ibm-plex uppercase tracking-widest text-brand-charcoal/50 mb-1">Members</p>
                <p className="font-outfit text-brand-charcoal/70">{bin?.member_count ?? 0}</p>
              </div>
              <div className="bg-brand-charcoal/[0.02] rounded-xl p-4">
                <p className="text-[10px] font-ibm-plex uppercase tracking-widest text-brand-charcoal/50 mb-1">Visibility</p>
                <p className="font-outfit text-brand-charcoal/70">{bin?.is_public ? "Public" : "Private"}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
