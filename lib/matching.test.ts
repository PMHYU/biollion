import { describe, expect, it } from "vitest";
import { damerauLevenshtein, matchAnswer, matchSingle, normalize, type AnswerEntry } from "./matching";

const one = (canonical: string, extra: Partial<AnswerEntry> = {}): AnswerEntry[] => [
  { id: canonical, canonical, ...extra },
];
const accepts = (input: string, answers: AnswerEntry[], opts = {}) => matchAnswer(input, answers, opts).matched;

const POLYSACCHARIDES: AnswerEntry[] = [
  { id: "starch", canonical: "starch" },
  { id: "glycogen", canonical: "glycogen" },
  { id: "cellulose", canonical: "cellulose" },
  { id: "chitin", canonical: "chitin" },
  { id: "amylopectin", canonical: "amylopectin" },
];

const ATP: AnswerEntry[] = [{ id: "atp", canonical: "adenosine triphosphate", exactAliases: ["ATP"] }];

describe("normalize", () => {
  it("lowercases, trims and collapses whitespace", () => {
    expect(normalize("  Glycogen   Phosphorylase ")).toBe("glycogen phosphorylase");
  });
  it("strips punctuation and treats hyphens as spaces", () => {
    expect(normalize("alpha-helix!")).toBe("alpha helix");
  });
  it("strips diacritics", () => {
    expect(normalize("glycógen")).toBe("glycogen");
  });
  it("drops a leading article", () => {
    expect(normalize("The ribosome")).toBe("ribosome");
    expect(normalize("an enzyme")).toBe("enzyme");
    expect(normalize("a nucleus")).toBe("nucleus");
  });
  it("turns Greek letters into names", () => {
    expect(normalize("α-helix")).toBe("alpha helix");
    expect(normalize("β-pleated sheet")).toBe("beta pleated sheet");
  });
  it("folds subscripts (CO₂ → co2)", () => {
    expect(normalize("CO₂")).toBe("co2");
  });
  it("removes apostrophes", () => {
    expect(normalize("Darwin's finches")).toBe("darwin finch");
  });
  it("singularises regular plurals", () => {
    expect(normalize("ribosomes")).toBe("ribosome");
    expect(normalize("arteries")).toBe("artery");
    expect(normalize("viruses")).toBe("virus");
    expect(normalize("ligases")).toBe("ligase");
    expect(normalize("bases")).toBe("base");
    expect(normalize("processes")).toBe("process");
    expect(normalize("red blood cells")).toBe("red blood cell");
  });
  it("handles irregular plurals from the exceptions list", () => {
    expect(normalize("mitochondria")).toBe(normalize("mitochondrion"));
    expect(normalize("stomata")).toBe(normalize("stoma"));
    expect(normalize("bacteria")).toBe(normalize("bacterium"));
    expect(normalize("nuclei")).toBe(normalize("nucleus"));
    expect(normalize("alveoli")).toBe(normalize("alveolus"));
  });
  it("leaves singular -is/-us/-ss words and 'species' alone", () => {
    expect(normalize("mitosis")).toBe("mitosis");
    expect(normalize("virus")).toBe("virus");
    expect(normalize("species")).toBe("species");
    expect(normalize("grass")).toBe("grass");
  });
});

describe("damerauLevenshtein", () => {
  it("counts an adjacent transposition as one edit", () => {
    expect(damerauLevenshtein("ab", "ba")).toBe(1);
    expect(damerauLevenshtein("chloroplsat", "chloroplast")).toBe(1);
  });
  it("computes classic distances", () => {
    expect(damerauLevenshtein("kitten", "sitting")).toBe(3);
    expect(damerauLevenshtein("", "abc")).toBe(3);
    expect(damerauLevenshtein("same", "same")).toBe(0);
  });
  it("caps at max + 1", () => {
    expect(damerauLevenshtein("glycogen", "cellulose", 2)).toBe(3);
  });
});

describe("exact matching", () => {
  it("matches the canonical form and returns its id", () => {
    const r = matchAnswer("Glycogen", POLYSACCHARIDES);
    expect(r).toMatchObject({ matched: true, canonicalId: "glycogen", canonical: "glycogen", wasFuzzy: false, reason: "exact" });
  });
  it("matches aliases", () => {
    const answers = one("hemoglobin", { aliases: ["haemoglobin"] });
    expect(matchAnswer("Haemoglobin", answers)).toMatchObject({ matched: true, canonical: "hemoglobin", wasFuzzy: false });
  });
  it("matches plural and singular forms of the same answer", () => {
    expect(accepts("ribosomes", one("ribosome"))).toBe(true);
    expect(accepts("mitochondria", one("mitochondrion"))).toBe(true);
    expect(accepts("stoma", one("stomata"))).toBe(true);
  });
  it("matches with a leading article and punctuation", () => {
    expect(accepts("the cell wall.", one("cell wall"))).toBe(true);
  });
  it("matches hyphen and space variants", () => {
    expect(accepts("alpha-helix", one("alpha helix"))).toBe(true);
    expect(accepts("α helix", one("alpha helix"))).toBe(true);
  });
  it("matches the spec example: 'phosphodiester' for 'phosphodiester bond'", () => {
    expect(accepts("phosphodiester", one("phosphodiester bond", { aliases: ["phosphodiester"] }))).toBe(true);
  });
  it("picks the right answer among several", () => {
    expect(matchAnswer("chitin", POLYSACCHARIDES).canonicalId).toBe("chitin");
  });
  it("rejects empty or punctuation-only input", () => {
    expect(matchAnswer("   ", POLYSACCHARIDES).reason).toBe("empty");
    expect(matchAnswer("?!", POLYSACCHARIDES).reason).toBe("empty");
  });
});

describe("exact-only abbreviations and formulas", () => {
  it("accepts an exact abbreviation in any case", () => {
    expect(accepts("ATP", ATP)).toBe(true);
    expect(accepts("atp", ATP)).toBe(true);
  });
  it("never fuzzy-matches ATP to ADP or AMP", () => {
    expect(accepts("ADP", ATP)).toBe(false);
    expect(accepts("AMP", ATP)).toBe(false);
  });
  it("does not confuse NAD with NADP, or DNA with RNA", () => {
    expect(accepts("NADP", one("nicotinamide adenine dinucleotide", { exactAliases: ["NAD", "NAD+"] }))).toBe(false);
    expect(accepts("RNA", one("deoxyribonucleic acid", { exactAliases: ["DNA"] }))).toBe(false);
  });
  it("does not accept CO for CO2", () => {
    expect(accepts("CO", one("carbon dioxide", { exactAliases: ["CO2"] }))).toBe(false);
    expect(accepts("CO₂", one("carbon dioxide", { exactAliases: ["CO2"] }))).toBe(true);
  });
  it("treats short plain aliases (≤ 4 chars) as exact-only too", () => {
    const rubp = one("ribulose bisphosphate", { aliases: ["RuBP"] });
    expect(accepts("RuBP", rubp)).toBe(true);
    expect(accepts("RuBQ", rubp)).toBe(false);
  });
  it("exactOnly answers are never fuzzy-matched, even long forms", () => {
    expect(accepts("carbon dioxde", one("carbon dioxide", { exactOnly: true }))).toBe(false);
    expect(accepts("carbon dioxde", one("carbon dioxide"))).toBe(true);
  });
  it("the long form of an abbreviated answer still allows typos", () => {
    expect(matchAnswer("adenosine triphosphte", ATP)).toMatchObject({ matched: true, wasFuzzy: true });
  });
});

describe("fuzzy matching accepts honest typos", () => {
  it("one missing letter in a 5–8 char word", () => {
    const r = matchAnswer("glycogn", POLYSACCHARIDES);
    expect(r).toMatchObject({ matched: true, canonical: "glycogen", wasFuzzy: true, reason: "fuzzy", distance: 1 });
  });
  it("one transposition", () => {
    expect(matchAnswer("chloroplsat", one("chloroplast")).wasFuzzy).toBe(true);
  });
  it("two edits in a 9+ char answer", () => {
    expect(accepts("endoplasmc reticulm", one("endoplasmic reticulum"))).toBe(true);
  });
  it("British/American spelling without an explicit alias", () => {
    expect(accepts("oesophagus", one("esophagus"))).toBe(true);
  });
  it("a typo of an alias that is also in the confusable lexicon", () => {
    expect(accepts("oestrogn", one("estrogen", { aliases: ["oestrogen"] }))).toBe(true);
  });
  it("a typo in a long single word", () => {
    expect(accepts("photosynthsis", one("photosynthesis"))).toBe(true);
    expect(accepts("helicas", one("helicase"))).toBe(true);
  });
});

describe("fuzzy matching refuses dangerous near-duplicates", () => {
  it("never fuzzy-matches inputs shorter than 5 characters", () => {
    expect(accepts("gluc", one("glucose"))).toBe(false);
    expect(accepts("ster", one("sterol"))).toBe(false);
  });
  it("allows only 1 edit for 5–8 character inputs", () => {
    expect(accepts("glycgn", POLYSACCHARIDES)).toBe(false);
  });
  it("allows only 2 edits for 9+ character inputs", () => {
    expect(accepts("photsynthsss", one("photosynthesis"))).toBe(false);
  });
  it("mitosis ≠ meiosis", () => {
    expect(accepts("meiosis", one("mitosis"))).toBe(false);
    expect(accepts("mitosis", one("meiosis"))).toBe(false);
  });
  it("mitosis ≠ miosis (a real word, so it might be a meiosis slip)", () => {
    expect(accepts("miosis", one("mitosis"))).toBe(false);
  });
  it("adenine ≠ guanine", () => {
    expect(accepts("guanine", one("adenine"))).toBe(false);
  });
  it("thymine ≠ thiamine", () => {
    expect(accepts("thiamine", one("thymine"))).toBe(false);
  });
  it("sucrose ≠ sucrase (substrate vs enzyme)", () => {
    expect(matchAnswer("sucrase", one("sucrose")).reason).toBe("near-miss");
  });
  it("lactose ≠ lactase, maltose ≠ maltase", () => {
    expect(accepts("lactase", one("lactose"))).toBe(false);
    expect(accepts("maltase", one("maltose"))).toBe(false);
  });
  it("nitrate ≠ nitrite", () => {
    expect(accepts("nitrite", one("nitrate"))).toBe(false);
  });
  it("hypertonic ≠ hypotonic (2 edits, but a different real word)", () => {
    expect(accepts("hypotonic", one("hypertonic"))).toBe(false);
  });
  it("endocytosis ≠ exocytosis", () => {
    expect(accepts("exocytosis", one("endocytosis"))).toBe(false);
  });
  it("anabolic ≠ catabolic", () => {
    expect(accepts("catabolic", one("anabolic"))).toBe(false);
  });
  it("glycogen ≠ glucagon", () => {
    expect(accepts("glucagon", one("glycogen"))).toBe(false);
    expect(accepts("glycogen", one("glucagon"))).toBe(false);
  });
  it("ileum ≠ ilium, afferent ≠ efferent", () => {
    expect(accepts("ilium", one("ileum"))).toBe(false);
    expect(accepts("efferent", one("afferent"))).toBe(false);
  });
  it("exact near-miss list entries are rejected with reason near-miss", () => {
    expect(matchAnswer("xylem", one("phloem"), { nearMisses: ["xylem"] }).reason).toBe("near-miss");
  });
  it("a typo closer to a near-miss than to the answer is rejected", () => {
    const answers = one("allopatric");
    expect(accepts("allopatrik", answers, { lexicon: [] })).toBe(true);
    expect(accepts("allopatrik", answers, { nearMisses: ["allopatrix"], lexicon: [] })).toBe(false);
  });
  it("refuses when two different answers are equally close", () => {
    const enzymes: AnswerEntry[] = [
      { id: "lipase", canonical: "lipase" },
      { id: "ligase", canonical: "ligase" },
    ];
    expect(accepts("liqase", enzymes, { lexicon: [] })).toBe(false);
    expect(matchAnswer("ligase", enzymes).canonicalId).toBe("ligase");
  });
  it("does not let exact matches be blocked by the lexicon", () => {
    expect(accepts("glucagon", one("glucagon"))).toBe(true);
    expect(accepts("sucrase", one("sucrase"))).toBe(true);
  });
});

describe("matchSingle", () => {
  it("matches a single target answer with aliases", () => {
    expect(matchSingle("Helicase", { canonical: "helicase" })).toMatchObject({ matched: true, wasFuzzy: false });
    expect(matchSingle("phosphodiester", { canonical: "phosphodiester bond", aliases: ["phosphodiester"] }).matched).toBe(true);
  });
  it("respects near-misses", () => {
    expect(matchSingle("meiosis", { canonical: "mitosis" }, { nearMisses: ["meiosis"] }).reason).toBe("near-miss");
  });
});
