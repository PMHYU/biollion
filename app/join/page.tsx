import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Ocean } from "@/components/ocean/Ocean";
import { getProfile } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { JoinForm } from "./JoinForm";

export const metadata: Metadata = { title: `Join · ${APP_NAME}` };

export default async function JoinPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; banned?: string }>;
}) {
  const { next = "/", banned } = await searchParams;
  const profile = await getProfile();
  if (profile && !profile.is_banned) redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/");

  return (
    <>
      <Ocean depth={40} labels={false} />
      <main className="relative z-10 mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
        <div className="glass p-5">
          <Link href="/" className="font-display text-[15px] uppercase tracking-[0.25em] text-drift hover:text-foam">
            ← {APP_NAME}
          </Link>
          <h1 className="mt-3 font-display text-[40px] uppercase leading-none tracking-[0.06em] text-foam glow-text">
            Join the dive
          </h1>
          {banned ? (
            <p className="mt-4 text-[14px] leading-relaxed text-coral" role="alert">
              This account has been banned from {APP_NAME}. Talk to your teacher if you think this is a mistake.
            </p>
          ) : (
            <>
              <p className="mt-2 text-[13px] leading-relaxed text-foam/80">
                Pick a nickname your classmates will see, and enter the class code.
              </p>
              <JoinForm next={next} />
            </>
          )}
        </div>
      </main>
    </>
  );
}
