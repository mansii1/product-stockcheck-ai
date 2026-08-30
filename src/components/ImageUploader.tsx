"use client";

import { useRef, useState } from "react";

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 8 * 1024 * 1024;

function validate(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return `"${file.name}" is not a supported image. Upload a JPEG, PNG or WebP.`;
  }
  if (file.size > MAX_BYTES) {
    return `"${file.name}" is ${(file.size / 1024 / 1024).toFixed(1)} MB. Please upload an image under 8 MB.`;
  }
  return null;
}

export default function ImageUploader({
  previewUrl,
  fileName,
  disabled,
  onSelect,
  onReject,
  onClear,
}: {
  previewUrl: string | null;
  fileName: string | null;
  disabled: boolean;
  onSelect: (file: File) => void;
  onReject: (message: string) => void;
  onClear: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleFile(file: File | undefined) {
    if (!file) return;
    const problem = validate(file);
    if (problem) {
      onReject(problem);
      return;
    }
    onSelect(file);
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6">
      <h2 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
        Customer&rsquo;s product image
      </h2>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          if (disabled) return;
          handleFile(event.dataTransfer.files?.[0]);
        }}
        className={`mt-3 rounded-lg border-2 border-dashed p-6 text-center transition ${
          isDragging
            ? "border-slate-900 bg-slate-50"
            : "border-slate-300 bg-slate-50/50"
        } ${disabled ? "opacity-60" : ""}`}
      >
        {previewUrl ? (
          <div className="flex flex-col items-center gap-3">
            {/* Blob URL of a user-selected file: next/image cannot optimise it. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Uploaded product"
              className="max-h-64 w-auto rounded-md border border-slate-200 object-contain"
            />
            <p className="max-w-full truncate text-sm text-slate-600">
              {fileName}
            </p>
          </div>
        ) : (
          <div className="py-6">
            <p className="text-sm font-medium text-slate-700">
              Drag a product photo here
            </p>
            <p className="mt-1 text-sm text-slate-500">
              JPEG, PNG or WebP &middot; up to 8 MB
            </p>
          </div>
        )}

        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {previewUrl ? "Choose a different image" : "Choose an image"}
          </button>
          {previewUrl && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                if (inputRef.current) inputRef.current.value = "";
                onClear();
              }}
              className="rounded-md px-4 py-2 text-sm font-medium text-slate-500 transition hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Clear
            </button>
          )}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(event) => handleFile(event.target.files?.[0])}
        />
      </div>
    </section>
  );
}
