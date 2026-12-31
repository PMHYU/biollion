"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdminAction } from "@/lib/admin";
import { checkNickname } from "@/lib/nickname";
import { adminDb } from "@/lib/supabase/admin";

function back(params: Record<string, string>): never {
  revalidatePath("/admin/players");
  redirect(`/admin/players?${new URLSearchParams(params)}`);
}

const Id = z.uuid();

export async function renamePlayer(rawId: string, fd: FormData) {
  await requireAdminAction();
  const id = Id.parse(rawId);
  const check = checkNickname(String(fd.get("nickname") ?? ""));
  if (!check.ok) back({ err: check.error });
  const { error } = await adminDb().from("profiles").update({ nickname: check.nickname }).eq("id", id);
  if (error) back({ err: error.code === "23505" ? "That nickname is taken." : error.message });
  back({ msg: `Renamed to ${check.nickname}.` });
}

export async function setBanned(rawId: string, banned: boolean) {
  const admin = await requireAdminAction();
  const id = Id.parse(rawId);
  if (id === admin.id) back({ err: "You can't ban yourself." });
  await adminDb().from("profiles").update({ is_banned: banned }).eq("id", id);
  back({ msg: banned ? "Player banned. They can't play or appear on leaderboards." : "Player unbanned." });
}

export async function resetStreak(rawId: string) {
  await requireAdminAction();
  await adminDb().from("profiles").update({ current_streak: 0 }).eq("id", Id.parse(rawId));
  back({ msg: "Streak reset to 0 (best streak and unlocked creatures are kept)." });
}
