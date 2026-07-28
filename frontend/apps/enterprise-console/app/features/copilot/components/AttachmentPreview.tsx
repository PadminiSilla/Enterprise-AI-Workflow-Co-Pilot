"use client";

import { Code2, FileImage, FileText, File, X } from "lucide-react";
import type { CopilotAttachment } from "../types";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileIcon(mimeType: string) {
  if (mimeType.startsWith("image/")) return FileImage;
  if (
    mimeType === "text/plain" ||
    mimeType === "application/pdf" ||
    mimeType === "application/msword" ||
    mimeType.includes("officedocument")
  )
    return FileText;
  if (
    mimeType.includes("json") ||
    mimeType.includes("javascript") ||
    mimeType.includes("typescript") ||
    mimeType.includes("xml") ||
    mimeType.includes("yaml") ||
    mimeType.includes("text/x-")
  )
    return Code2;
  return File;
}

/**
 * AttachmentChip
 *
 * Renders a single attachment as a compact chip with:
 * - File-type icon (image / document / code / generic)
 * - Truncated name
 * - Formatted size
 * - Optional remove button (omit onRemove when displaying read-only, e.g. in ConversationMessage)
 *
 * Single responsibility: attachment display & removal UI only.
 */
export function AttachmentChip({
  attachment,
  onRemove
}: {
  attachment: CopilotAttachment;
  onRemove?: (id: string) => void;
}) {
  const Icon = getFileIcon(attachment.type);

  return (
    <div
      className="inline-flex max-w-xs items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-300 transition-all duration-200 animate-in fade-in slide-in-from-left-1"
      title={attachment.name}
    >
      <Icon className="h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden="true" />
      <span className="truncate max-w-[140px]">{attachment.name}</span>
      <span className="shrink-0 text-slate-500">{formatSize(attachment.size)}</span>
      {onRemove ? (
        <button
          type="button"
          onClick={() => onRemove(attachment.id)}
          className="ml-0.5 rounded-full p-0.5 text-slate-400 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
          aria-label={`Remove ${attachment.name}`}
        >
          <X className="h-3 w-3" />
        </button>
      ) : null}
    </div>
  );
}

/**
 * AttachmentList
 *
 * Renders a row of AttachmentChips.
 */
export function AttachmentList({
  attachments,
  onRemove
}: {
  attachments: CopilotAttachment[];
  onRemove?: (id: string) => void;
}) {
  if (!attachments.length) return null;
  return (
    <div className="flex flex-wrap gap-2" aria-label="Attached files" role="list">
      {attachments.map((attachment) => (
        <div key={attachment.id} role="listitem">
          <AttachmentChip attachment={attachment} onRemove={onRemove} />
        </div>
      ))}
    </div>
  );
}
