"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function UploadWidget({ examId }: { examId: string }) {
  const router = useRouter();
  const [fileStatus, setFileStatus] = useState<string>("");
  const [notesStatus, setNotesStatus] = useState<string>("");
  const [notes, setNotes] = useState("");

  async function uploadFile(file: File) {
    setFileStatus(`Uploading ${file.name}…`);

    const formData = new FormData();
    formData.set("examId", examId);
    formData.set("file", file);

    const response = await fetch("/api/documents/upload", {
      method: "POST",
      body: formData,
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.error || "Upload failed");
    }

    setFileStatus(`Processed ${file.name} into ${payload.chunkCount} chunks.`);
    router.refresh();
  }

  async function saveNotes() {
    setNotesStatus("Processing pasted notes…");

    const response = await fetch("/api/documents/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        examId,
        fileName: "Pasted notes",
        notes,
      }),
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.error || "Notes upload failed");
    }

    setNotes("");
    setNotesStatus(`Notes processed into ${payload.chunkCount} chunks.`);
    router.refresh();
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5">
        <h3 className="text-lg font-semibold text-slate-900">Upload files</h3>
        <p className="mt-2 text-sm text-slate-500">PDF, DOCX, PPTX, TXT, and Markdown are supported.</p>
        <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-8 text-center hover:border-slate-400">
          <span className="font-medium text-slate-800">Choose a file</span>
          <span className="mt-1 text-sm text-slate-500">We extract, chunk, and index it immediately.</span>
          <input
            className="hidden"
            type="file"
            accept=".pdf,.docx,.pptx,.txt,.md,.markdown"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              try {
                await uploadFile(file);
              } catch (error) {
                setFileStatus(error instanceof Error ? error.message : "Upload failed");
              } finally {
                event.currentTarget.value = "";
              }
            }}
          />
        </label>
        {fileStatus ? <p className="mt-3 text-sm text-slate-600">{fileStatus}</p> : null}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <h3 className="text-lg font-semibold text-slate-900">Paste notes</h3>
        <p className="mt-2 text-sm text-slate-500">Great for lecture summaries, revision notes, and copied textbook sections.</p>
        <textarea
          className="mt-4 min-h-48 w-full rounded-xl border border-slate-300 p-3"
          placeholder="Paste lecture notes here…"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
        <button
          type="button"
          className="mt-3 rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-60"
          disabled={notes.trim().length < 50}
          onClick={async () => {
            try {
              await saveNotes();
            } catch (error) {
              setNotesStatus(error instanceof Error ? error.message : "Notes upload failed");
            }
          }}
        >
          Save notes
        </button>
        {notesStatus ? <p className="mt-3 text-sm text-slate-600">{notesStatus}</p> : null}
      </div>
    </div>
  );
}
