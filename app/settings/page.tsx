import type { Metadata } from "next";
import Link from "next/link";
import { Ocean } from "@/components/ocean/Ocean";
import { getProfile } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { SettingsForm } from "./SettingsForm";

export const metadata: Metadata = { title: `Settings · ${APP_NAME}` };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const profile = await getProfile();
  return (
    <>
      <Ocean depth={300} labels={false} />
      <main className="relative z-10 mx-auto max-w-md px-4 py-8">
        <div className="glass p-5">
          <Link href="/" className="font-display text-[15px] uppercase tracking-[0.25em] text-drift hover:text-foam">
            ← Home
          </Link>
          <h1 className="mt-3 font-display text-[40px] uppercase leading-none tracking-[0.06em] text-foam glow-text">Settings</h1>
          <SettingsForm nickname={profile?.nickname ?? null} />
        </div>
      </main>
    </>
  );
}
