import { getProfile } from "@/lib/auth";
import { exportAll } from "@/lib/content-io";
import { appToday } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET() {
  const profile = await getProfile();
  if (!profile?.is_admin || profile.is_banned) return new Response("Not found", { status: 404 });
  const data = await exportAll();
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="biollion-content-${appToday()}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
