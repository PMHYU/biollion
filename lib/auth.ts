import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { adminDb } from "./supabase/admin";
import { createSessionClient } from "./supabase/server";

export interface Profile {
  id: string;
  nickname: string;
  is_admin: boolean;
  is_banned: boolean;
  current_streak: number;
  best_streak: number;
  last_daily_date: string | null;
}

export const getUserId = cache(async (): Promise<string | null> => {
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims?.sub ?? null;
});

export const getProfile = cache(async (): Promise<Profile | null> => {
  const userId = await getUserId();
  if (!userId) return null;
  const { data } = await adminDb()
    .from("profiles")
    .select("id, nickname, is_admin, is_banned, current_streak, best_streak, last_daily_date")
    .eq("id", userId)
    .maybeSingle();
  return (data as Profile | null) ?? null;
});

export async function requireProfile(next: string): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect(`/join?next=${encodeURIComponent(next)}`);
  if (profile.is_banned) redirect("/join?banned=1");
  return profile;
}

export async function requireProfileForAction(): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) throw new Error("Not signed in");
  if (profile.is_banned) throw new Error("Account banned");
  return profile;
}
