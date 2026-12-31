"use server";

import { revalidatePath } from "next/cache";
import { requireProfileForAction } from "@/lib/auth";
import { checkNickname } from "@/lib/nickname";
import { adminDb } from "@/lib/supabase/admin";

export interface RenameState {
  ok?: string;
  error?: string;
}

export async function renameSelf(_prev: RenameState, formData: FormData): Promise<RenameState> {
  let profile;
  try {
    profile = await requireProfileForAction();
  } catch {
    return { error: "Join your class first." };
  }
  const check = checkNickname(String(formData.get("nickname") ?? ""));
  if (!check.ok) return { error: check.error };
  if (check.nickname === profile.nickname) return { ok: "That's already your nickname." };
  const { error } = await adminDb().from("profiles").update({ nickname: check.nickname }).eq("id", profile.id);
  if (error) return { error: error.code === "23505" ? "That nickname is taken. Try another." : "Couldn't save. Try again." };
  revalidatePath("/", "layout");
  return { ok: `You're now ${check.nickname}.` };
}
