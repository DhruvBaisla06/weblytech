"use client";

import { useState } from "react";
import { requestUpload } from "@/app/crm/actions/portfolio";
import { inputClass, labelClass } from "./ui";

const ACCEPT = "image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm";

/**
 * Uploads a file straight to object storage with a presigned URL, then fills
 * the media form's URL/kind fields. The server validates type and size before
 * issuing the URL; nothing is stored in the browser.
 */
export function MediaUploader({ projectId, enabled }: { projectId: string; enabled: boolean }) {
  const [status, setStatus] = useState<{ tone: "idle" | "busy" | "ok" | "error"; text: string }>({ tone: "idle", text: "" });

  if (!enabled) {
    return (
      <p className="text-xs text-cream-100/55">
        Direct upload needs object storage (Settings → Integrations). Until then, add files to <code className="font-mono">public/work/&lt;slug&gt;/</code> in the
        repository and enter their path below.
      </p>
    );
  }

  async function onFile(file: File, form: HTMLFormElement | null) {
    setStatus({ tone: "busy", text: `Uploading ${file.name}…` });
    const target = await requestUpload({ projectId, contentType: file.type, size: file.size });
    if (!target.ok) return setStatus({ tone: "error", text: target.error });
    try {
      const res = await fetch(target.uploadUrl, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
      if (!res.ok) throw new Error(`Storage responded ${res.status}`);
    } catch (e) {
      return setStatus({ tone: "error", text: `Upload failed: ${e instanceof Error ? e.message : "network error"}. Check the bucket CORS rule.` });
    }
    if (form) {
      (form.elements.namedItem("url") as HTMLInputElement).value = target.publicUrl;
      (form.elements.namedItem("storageKey") as HTMLInputElement).value = target.key;
      (form.elements.namedItem("kind") as HTMLSelectElement).value = target.kind === "video" ? "VIDEO" : "IMAGE";
    }
    setStatus({ tone: "ok", text: "Uploaded. Add the description below and save." });
  }

  return (
    <div>
      <label htmlFor="upload" className={labelClass}>
        Upload a file (images up to 10 MB, video up to 250 MB)
      </label>
      <input id="upload" type="file" accept={ACCEPT} className={`${inputClass} file:mr-3 file:rounded-control file:border-0 file:bg-white/10 file:px-3 file:py-1 file:text-white`} onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0], e.currentTarget.form)} />
      <p role="status" aria-live="polite" className={`mt-1 text-xs ${status.tone === "error" ? "text-signal-red" : status.tone === "ok" ? "text-signal-green" : "text-cream-100/60"}`}>
        {status.text}
      </p>
    </div>
  );
}
