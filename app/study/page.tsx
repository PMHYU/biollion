import type { Metadata } from "next";
import { Ocean } from "@/components/ocean/Ocean";
import { SUBTOPICS, THEMES } from "@/content/syllabus";
import { requireProfile } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { StudyFilters } from "./StudyFilters";

export const metadata: Metadata = { title: `Study dive · ${APP_NAME}` };

export default async function StudyPage() {
  const profile = await requireProfile("/study");
  return (
    <>
      <Ocean depth={150} labels={false} />
      <main className="relative z-10 mx-auto flex min-h-dvh max-w-xl flex-col px-4 py-8">
        <StudyFilters
          nickname={profile.nickname}
          themes={Object.entries(THEMES).map(([code, name]) => ({ code, name }))}
          subtopics={SUBTOPICS.map((s) => ({ code: s.code, title: s.title, theme: s.theme, hlOnly: s.hlOnly }))}
        />
      </main>
    </>
  );
}
