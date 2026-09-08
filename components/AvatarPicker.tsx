"use client";

import { useRef, useState } from "react";
import { useApp } from "./AppProvider";
import { Icon, Pav } from "./ui";
import { AVATAR_ACCEPT, fileToAvatarDataUrl } from "@/lib/avatar";

// Profile photo control: click (or drop a file on) the avatar to replace it.
// The image is cropped square and downscaled in the browser before it's saved.
// `name`/`sub` let a page show its live (unsaved) form values beside the photo.
export default function AvatarPicker({ name, sub }: { name?: string; sub?: string }) {
  const { user, saveAvatar } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  async function handleFile(file: File | undefined) {
    if (!file || busy) return;
    setError("");
    setBusy(true);
    try {
      await saveAvatar(await fileToAvatarDataUrl(file));
    } catch (e) {
      setError((e as Error).message || "Couldn't update your photo.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = ""; // allow re-picking the same file
    }
  }

  async function remove() {
    if (busy) return;
    setError("");
    setBusy(true);
    try { await saveAvatar(null); }
    catch (e) { setError((e as Error).message || "Couldn't remove your photo."); }
    finally { setBusy(false); }
  }

  const display = name?.trim() || user.full_name;

  return (
    <div className="avatar-edit">
      <button
        type="button"
        className={`avatar-drop ${dragging ? "over" : ""}`}
        aria-label={user.avatar_url ? "Change profile photo" : "Upload a profile photo"}
        disabled={busy}
        onClick={() => fileRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files?.[0]); }}
      >
        <Pav name={display} src={user.avatar_url} size="xl" decorative />
        <span className="avatar-veil" aria-hidden="true">
          <Icon name={busy ? "upload" : "camera"} size={20} />
          <span>{busy ? "Saving…" : "Change"}</span>
        </span>
      </button>

      <div className="avatar-side">
        <div className="avatar-name">{display}</div>
        <div className="avatar-sub">{sub?.trim() || user.email}</div>
        <div className="avatar-btns">
          <button type="button" className="btn btn-soft btn-sm" disabled={busy} onClick={() => fileRef.current?.click()}>
            <Icon name="upload" size={15} />{user.avatar_url ? "Change photo" : "Upload photo"}
          </button>
          {user.avatar_url && (
            <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={remove}>Remove</button>
          )}
        </div>
        <p className={`avatar-hint ${error ? "err" : ""}`}>
          {error || "JPG, PNG, GIF or WebP · up to 8 MB · cropped to a square"}
        </p>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept={AVATAR_ACCEPT}
        className="visually-hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
    </div>
  );
}
