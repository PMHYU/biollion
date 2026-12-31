"use client";

import { useState } from "react";

export function ShareButtons({ runId, text }: { runId: string; text: string }) {
  const [status, setStatus] = useState<string | null>(null);
  const imageUrl = `/api/share/${runId}`;

  const copy = async () => {
    const full = `${text}\n${window.location.origin}`;
    try {
      await navigator.clipboard.writeText(full);
      setStatus("Copied!");
    } catch {
      setStatus("Couldn't copy. Select the text and copy it yourself.");
    }
  };

  const shareImage = async () => {
    try {
      const blob = await (await fetch(imageUrl)).blob();
      const file = new File([blob], "biollion-dive.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text });
        return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "biollion-dive.png";
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setStatus("Couldn't share the image.");
    }
  };

  return (
    <div className="mt-4">
      <div className="flex justify-center gap-2">
        <button
          type="button"
          onClick={copy}
          className="border-2 border-coral bg-coral/20 px-4 py-2 font-display text-[20px] uppercase tracking-[0.15em] text-coral hover:bg-coral/30"
        >
          Copy result
        </button>
        <button
          type="button"
          onClick={shareImage}
          className="border-2 border-lumen/70 px-4 py-2 font-display text-[20px] uppercase tracking-[0.15em] text-lumen hover:bg-lumen/10"
        >
          Share card
        </button>
      </div>
      <p className="mt-2 min-h-4 text-[12px] text-drift" role="status">
        {status}
      </p>
    </div>
  );
}
