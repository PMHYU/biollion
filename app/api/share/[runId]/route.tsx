import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { z } from "zod";
import { APP_NAME, TAGLINE } from "@/lib/brand";
import { adminDb } from "@/lib/supabase/admin";
import { TIER_BY_ID, type ItemTier } from "@/lib/tiers";
import { diveNumber } from "@/lib/time";

export const runtime = "nodejs";

async function loadVt323(): Promise<Buffer | null> {
  try {
    return await readFile(join(process.cwd(), "assets", "fonts", "vt323-latin-400-normal.woff"));
  } catch {
    return null;
  }
}

export async function GET(_req: Request, { params }: { params: Promise<{ runId: string }> }) {
  const parsed = z.uuid().safeParse((await params).runId);
  if (!parsed.success) return new Response("Not found", { status: 404 });

  const db = adminDb();
  const { data: run } = await db
    .from("daily_runs")
    .select("id, date, total_points, finished_at, dive_number")
    .eq("id", parsed.data)
    .maybeSingle();
  if (!run?.finished_at) return new Response("Not found", { status: 404 });
  const { data: items } = await db.from("daily_run_items").select("position, tier").eq("run_id", run.id).order("position");

  const depth = `${(run.total_points * 10).toLocaleString("en-US")} m`;
  const number = run.dive_number ?? diveNumber(run.date);
  const title = `${APP_NAME} #${number}`;
  const font = await loadVt323();

  const squares = Array.from({ length: 7 }, (_, i) => {
    const tier = items?.find((it) => it.position === i + 1)?.tier as ItemTier | null | undefined;
    return tier && tier !== "miss" ? TIER_BY_ID[tier].hex : "#1b2c47";
  });

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(180deg, #1578ad 0%, #0a2f66 25%, #081b3c 50%, #050a14 80%, #050d26 100%)",
          color: "#e8f1ff",
          fontFamily: font ? "VT323" : "monospace",
        }}
      >
        <div style={{ fontSize: 56, letterSpacing: 6, textTransform: "uppercase", opacity: 0.9 }}>{title}</div>
        <div style={{ fontSize: 28, letterSpacing: 10, color: "#8ea3c6", marginTop: 24 }}>DEPTH</div>
        <div style={{ fontSize: 170, lineHeight: 1, color: "#4de3ff", textShadow: "0 0 30px rgba(77,227,255,0.6)" }}>{depth}</div>
        <div style={{ display: "flex", gap: 18, marginTop: 36 }}>
          {squares.map((c, i) => (
            <div key={i} style={{ width: 64, height: 64, background: c, border: "3px solid #050a14", boxShadow: `0 0 18px ${c}` }} />
          ))}
        </div>
        <div style={{ fontSize: 34, letterSpacing: 6, color: "#ff5d8f", marginTop: 40, textTransform: "uppercase" }}>{TAGLINE}</div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: font ? [{ name: "VT323", data: font, style: "normal", weight: 400 }] : undefined,
      headers: { "Cache-Control": "public, max-age=3600" },
    },
  );
}
