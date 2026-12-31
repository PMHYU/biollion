import type { Metadata } from "next";
import { OceanPlayground } from "./OceanPlayground";

export const metadata: Metadata = {
  title: "Ocean playground · Biollion",
  robots: { index: false },
};

export default function Page() {
  return <OceanPlayground />;
}
