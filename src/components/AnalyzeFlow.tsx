"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import AnalysisReport from "@/components/AnalysisReport";
import ImageUploader from "@/components/ImageUploader";
import MaterialsTable from "@/components/MaterialsTable";
import VerdictBanner from "@/components/VerdictBanner";
import type { AnalyzeResponse } from "@/lib/types";

type Problem = { kind: "error" | "notFound"; message: string };

export default function AnalyzeFlow() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function selectFile(selected: File) {
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
    setResult(null);
    setProblem(null);
  }

  function clear() {
    setFile(null);
    setPreviewUrl(null);
    setResult(null);
    setProblem(null);
  }

  async function analyze() {
    if (!file || isAnalyzing) return;

    setIsAnalyzing(true);
    setResult(null);
    setProblem(null);

    try {
      const body = new FormData();
      body.append("image", file);

      const response = await fetch("/api/analyze", { method: "POST", body });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setProblem({
          kind: response.status === 422 ? "notFound" : "error",
          message:
            payload?.error ??
            `Analysis failed (HTTP ${response.status}). Please try again.`,
        });
        return;
      }
      setResult(payload as AnalyzeResponse);
    } catch {
      setProblem({
        kind: "error",
        message:
          "Could not reach the server. Check that the dev server is running and try again.",
      });
    } finally {
      setIsAnalyzing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Check a customer&rsquo;s product request
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload the photo the customer sent. The AI identifies the product and
          the materials it needs, then we check those against current stock.
        </p>
      </div>

      <ImageUploader
        previewUrl={previewUrl}
        fileName={file?.name ?? null}
        disabled={isAnalyzing}
        onSelect={selectFile}
        onReject={(message) => {
          setProblem({ kind: "error", message });
          setResult(null);
        }}
        onClear={clear}
      />

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={analyze}
          disabled={!file || isAnalyzing}
          className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {isAnalyzing && (
            <span
              aria-hidden
              className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
            />
          )}
          {isAnalyzing ? "Analyzing image…" : "Analyze product"}
        </button>
        {isAnalyzing && (
          <p className="text-sm text-slate-500">
            Sending the photo and our inventory catalog to the AI model. This
            usually takes a few seconds.
          </p>
        )}
      </div>

      {problem && (
        <div
          role="alert"
          className={`rounded-xl border p-5 text-sm ${
            problem.kind === "notFound"
              ? "border-amber-200 bg-amber-50 text-amber-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          <p className="font-semibold">
            {problem.kind === "notFound"
              ? "No product identified"
              : "Something went wrong"}
          </p>
          <p className="mt-1">{problem.message}</p>
        </div>
      )}

      {result && (
        <div className="space-y-6">
          <AnalysisReport report={result.report} />
          <MaterialsTable materials={result.materials} />
          <VerdictBanner verdict={result.verdict} />
          <p className="text-sm text-slate-500">
            Stock levels come from the{" "}
            <Link
              href="/inventory"
              className="font-medium text-slate-700 underline underline-offset-2 hover:text-slate-900"
            >
              inventory
            </Link>
            . Adjust quantities there and analyze again to see the result change.
          </p>
        </div>
      )}
    </div>
  );
}
