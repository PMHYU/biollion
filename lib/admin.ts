import "server-only";
import { notFound } from "next/navigation";
import { getProfile, type Profile } from "./auth";

export async function requireAdmin(): Promise<Profile> {
  const profile = await getProfile();
  if (!profile?.is_admin || profile.is_banned) notFound();
  return profile;
}

export async function requireAdminAction(): Promise<Profile> {
  const profile = await getProfile();
  if (!profile?.is_admin || profile.is_banned) throw new Error("Admins only");
  return profile;
}

export function splitList(value: FormDataEntryValue | null): string[] {
  return String(value ?? "")
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export const joinList = (items: readonly string[] | null | undefined) => (items ?? []).join(", ");

export function newContentId(prefix: "p" | "s"): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}
