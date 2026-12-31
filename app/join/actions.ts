"use server";

import { redirect } from "next/navigation";
import { checkNickname } from "@/lib/nickname";
import { adminDb } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";

export interface JoinState {
  error?: string;
  field?: "nickname" | "code";
}

function safeNext(value: FormDataEntryValue | null): string {
  const s = typeof value === "string" ? value : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/";
}

export async function joinClass(_prev: JoinState, formData: FormData): Promise<JoinState> {
  const expected = process.env.CLASS_JOIN_CODE?.trim();
  if (!expected) return { error: "Joining isn't set up yet: the class code is missing on the server." };

  const code = String(formData.get("code") ?? "").trim();
  if (code.toLowerCase() !== expected.toLowerCase()) return { error: "That class code isn't right.", field: "code" };

  const check = checkNickname(String(formData.get("nickname") ?? ""));
  if (!check.ok) return { error: check.error, field: "nickname" };

  const supabase = await createSessionClient();
  let {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    const { data, error } = await supabase.auth.signInAnonymously();
    if (error || !data.user) {
      console.error("Anonymous sign-in failed:", error?.message);
      return {
        error: error?.message?.includes("disabled")
          ? "Anonymous sign-ins are turned off in Supabase. Ask your teacher to enable them."
          : "Couldn't sign you in right now. Try again in a minute.",
      };
    }
    user = data.user;
  }

  const db = adminDb();
  const { data: existing } = await db.from("profiles").select("id").eq("id", user.id).maybeSingle();
  if (!existing) {
    const { error } = await db.from("profiles").insert({ id: user.id, nickname: check.nickname });
    if (error) {
      if (error.code === "23505") return { error: "That nickname is taken. Try another.", field: "nickname" };
      console.error("Profile insert failed:", error.message);
      return { error: "Couldn't create your profile. Try again." };
    }
  }

  redirect(safeNext(formData.get("next")));
}
