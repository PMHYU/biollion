import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: `Admin · ${APP_NAME}`, robots: { index: false } };
export const dynamic = "force-dynamic";

const NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/prompts", label: "Prompts" },
  { href: "/admin/inbox", label: "Inbox" },
  { href: "/admin/study", label: "Study" },
  { href: "/admin/schedule", label: "Schedule" },
  { href: "/admin/import", label: "Import / export" },
  { href: "/admin/players", label: "Players" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="min-h-dvh bg-[linear-gradient(180deg,#081b3c_0%,#050a14_40%)]">
      <header className="border-b border-line bg-abyss/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
          <Link href="/" className="font-display text-[24px] uppercase tracking-[0.1em] text-foam">
            {APP_NAME} <span className="text-coral">admin</span>
          </Link>
          <nav className="flex flex-wrap gap-1" aria-label="Admin sections">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className="px-2.5 py-1 text-[13px] text-foam/80 hover:bg-shallow hover:text-foam"
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <span className="ml-auto text-[12px] text-drift">Signed in as {admin.nickname}</span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
