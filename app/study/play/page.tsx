import type { Metadata } from "next";
import { requireProfile } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { parseStudyParams, studyQuery } from "@/lib/study";
import { StudyGame } from "./StudyGame";

export const metadata: Metadata = { title: `Study dive · ${APP_NAME}` };

export default async function StudyPlayPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { filters, timer } = parseStudyParams(await searchParams);
  const query = studyQuery(filters, timer);
  await requireProfile(`/study/play?${query}`);
  return <StudyGame key={query} filters={filters} timer={timer} />;
}
