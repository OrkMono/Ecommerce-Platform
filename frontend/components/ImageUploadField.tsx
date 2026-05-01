"use client";
// components/ImageUploadField.tsx
// Reusable image input that supports both a URL and a local file upload.
// Calls the admin-only POST /upload/image endpoint for local files.

import { useRef, useState } from "react";
import { Upload, Link as LinkIcon, X } from "lucide-react";
import { getToken } from "@/lib/auth";

const BACKEND = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8001";

interface Props {
  value: string;           // current image URL (controlled)
  onChange: (url: string) => void;
  label?: string;
  placeholder?: string;
}

export default function ImageUploadField({
  value,
  onChange,
  label = "Image",
  placeholder = "https://...",
}: Props) {
  const [tab, setTab] = useState<"url" | "upload">("url");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError("");
    setUploading(true);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const token = getToken();
      const res = await fetch(`${BACKEND}/upload/image`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: "Upload failed" }));
        throw new Error(err.detail ?? "Upload failed");
      }

      const data = await res.json();
      // data.url is like /static/uploads/abc.jpg — make it absolute
      onChange(`${BACKEND}${data.url}`);
      setTab("url"); // switch back so the URL is visible
    } catch (err: any) {
      setUploadError(err.message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div>
      {label && (
        <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
      )}

      {/* Tab switcher */}
      <div className="flex rounded-lg border border-slate-300 overflow-hidden text-sm mb-2">
        <button
          type="button"
          onClick={() => setTab("url")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 transition-colors ${
            tab === "url"
              ? "bg-cyan-600 text-white font-semibold"
              : "bg-white text-slate-500 hover:bg-slate-50"
          }`}
        >
          <LinkIcon size={13} /> Image URL
        </button>
        <button
          type="button"
          onClick={() => setTab("upload")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 transition-colors ${
            tab === "upload"
              ? "bg-cyan-600 text-white font-semibold"
              : "bg-white text-slate-500 hover:bg-slate-50"
          }`}
        >
          <Upload size={13} /> Upload File
        </button>
      </div>

      {/* URL tab */}
      {tab === "url" && (
        <input
          type="url"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="input-field"
          placeholder={placeholder}
        />
      )}

      {/* Upload tab */}
      {tab === "upload" && (
        <div
          className="border-2 border-dashed border-slate-300 rounded-lg p-5 text-center cursor-pointer hover:border-cyan-400 hover:bg-cyan-50 transition-colors"
          onClick={() => fileRef.current?.click()}
        >
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={handleFile}
          />
          {uploading ? (
            <p className="text-sm text-cyan-600 font-medium">Uploading…</p>
          ) : (
            <>
              <Upload size={24} className="mx-auto mb-2 text-slate-400" />
              <p className="text-sm text-slate-500">Click to choose a file</p>
              <p className="text-xs text-slate-400 mt-1">JPEG, PNG, WEBP, GIF · max 5 MB</p>
            </>
          )}
          {uploadError && (
            <p className="text-xs text-red-500 mt-2">{uploadError}</p>
          )}
        </div>
      )}

      {/* Preview */}
      {value && (
        <div className="mt-2 relative group w-full h-28 rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
          <img
            src={value}
            alt="preview"
            className="w-full h-full object-cover"
            onError={(e) => (e.currentTarget.style.display = "none")}
          />
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute top-1.5 right-1.5 bg-black/60 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
            title="Remove image"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
