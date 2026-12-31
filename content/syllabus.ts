export type Theme = "A" | "B" | "C" | "D";
export type Level = "SL" | "HL";

export const THEMES: Record<Theme, string> = {
  A: "Unity and diversity",
  B: "Form and function",
  C: "Interaction and interdependence",
  D: "Continuity and change",
};

export interface Subtopic {
  code: string;
  title: string;
  theme: Theme;
  hlOnly: boolean;
}

const t = (code: string, title: string, hlOnly = false): Subtopic => ({
  code,
  title,
  theme: code[0] as Theme,
  hlOnly,
});

export const SUBTOPICS: readonly Subtopic[] = [
  t("A1.1", "Water"),
  t("A1.2", "Nucleic acids"),
  t("A2.1", "Origins of cells", true),
  t("A2.2", "Cell structure"),
  t("A2.3", "Viruses", true),
  t("A3.1", "Diversity of organisms"),
  t("A3.2", "Classification and cladistics", true),
  t("A4.1", "Evolution and speciation"),
  t("A4.2", "Conservation of biodiversity"),

  t("B1.1", "Carbohydrates and lipids"),
  t("B1.2", "Proteins"),
  t("B2.1", "Membranes and membrane transport"),
  t("B2.2", "Organelles and compartmentalization"),
  t("B2.3", "Cell specialization"),
  t("B3.1", "Gas exchange"),
  t("B3.2", "Transport"),
  t("B3.3", "Muscle and motility", true),
  t("B4.1", "Adaptation to environment"),
  t("B4.2", "Ecological niches"),

  t("C1.1", "Enzymes and metabolism"),
  t("C1.2", "Cell respiration"),
  t("C1.3", "Photosynthesis"),
  t("C2.1", "Chemical signalling", true),
  t("C2.2", "Neural signalling"),
  t("C3.1", "Integration of body systems"),
  t("C3.2", "Defence against disease"),
  t("C4.1", "Populations and communities"),
  t("C4.2", "Transfers of energy and matter"),

  t("D1.1", "DNA replication"),
  t("D1.2", "Protein synthesis"),
  t("D1.3", "Mutations and gene editing"),
  t("D2.1", "Cell and nuclear division"),
  t("D2.2", "Gene expression", true),
  t("D2.3", "Water potential"),
  t("D3.1", "Reproduction"),
  t("D3.2", "Inheritance"),
  t("D3.3", "Homeostasis"),
  t("D4.1", "Natural selection"),
  t("D4.2", "Stability and change"),
  t("D4.3", "Climate change"),
];

export const SUBTOPIC_BY_CODE: ReadonlyMap<string, Subtopic> = new Map(SUBTOPICS.map((s) => [s.code, s]));

export const subtopicLabel = (code: string) => {
  const s = SUBTOPIC_BY_CODE.get(code);
  return s ? `${s.code} ${s.title}` : code;
};
