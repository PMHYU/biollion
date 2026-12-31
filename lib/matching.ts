export interface AnswerEntry {
  id: string;
  canonical: string;
  aliases?: readonly string[];
  exactAliases?: readonly string[];
  exactOnly?: boolean;
}

export interface MatchOptions {
  nearMisses?: readonly string[];
  lexicon?: readonly string[];
}

export type MatchReason = "exact" | "fuzzy" | "near-miss" | "empty" | "no-match";

export interface MatchResult {
  matched: boolean;
  canonicalId?: string;
  canonical?: string;
  wasFuzzy: boolean;
  reason: MatchReason;
  distance?: number;
}

const GREEK: Record<string, string> = {
  α: "alpha",
  β: "beta",
  γ: "gamma",
  δ: "delta",
  ε: "epsilon",
  κ: "kappa",
  λ: "lambda",
  μ: "mu",
  σ: "sigma",
  ω: "omega",
};

const IRREGULAR_PLURALS: Record<string, string> = {
  stomata: "stoma",
  mitochondria: "mitochondrion",
  bacteria: "bacterium",
  nuclei: "nucleus",
  nucleoli: "nucleolus",
  fungi: "fungus",
  alveoli: "alveolus",
  bronchi: "bronchus",
  bronchioles: "bronchiole",
  villi: "villus",
  microvilli: "microvillus",
  cilia: "cilium",
  flagella: "flagellum",
  phyla: "phylum",
  taxa: "taxon",
  genera: "genus",
  loci: "locus",
  hyphae: "hypha",
  larvae: "larva",
  algae: "alga",
  ova: "ovum",
  spermatozoa: "spermatozoon",
  protozoa: "protozoan",
  ganglia: "ganglion",
  criteria: "criterion",
  phenomena: "phenomenon",
  vertebrae: "vertebra",
  antennae: "antenna",
  leaves: "leaf",
  teeth: "tooth",
  feet: "foot",
  mice: "mouse",
  geese: "goose",
  children: "child",
  women: "woman",
  men: "man",
  lice: "louse",
  oxen: "ox",
  calves: "calf",
  wolves: "wolf",
  halves: "half",
  lives: "life",
  thylakoids: "thylakoid",
  testes: "testis",
  ovaries: "ovary",
  appendices: "appendix",
  matrices: "matrix",
  indices: "index",
  vortices: "vortex",
  cortices: "cortex",
  plasmodesmata: "plasmodesma",
  gases: "gas",
  analyses: "analysis",
  syntheses: "synthesis",
  hypotheses: "hypothesis",
  axes: "axis",
};

const NOT_PLURAL = new Set([
  "species",
  "series",
  "diabetes",
  "herpes",
  "rabies",
  "measles",
  "mumps",
  "tetanus",
  "pancreas",
  "chiasmus",
  "lens",
  "iris",
  "pelvis",
  "testis",
  "penis",
  "clitoris",
  "fetus",
  "foetus",
  "uterus",
  "thymus",
  "virus",
  "fungus",
  "nucleus",
  "humerus",
  "radius",
  "atlas",
  "gas",
  "bus",
  "mass",
  "bias",
  "corpus",
  "callus",
  "stimulus",
  "calculus",
  "status",
  "plus",
  "ileus",
  "always",
  "has",
  "was",
  "is",
  "as",
  "this",
]);

function singularizeWord(w: string): string {
  if (w.length <= 3) return w;
  const irregular = IRREGULAR_PLURALS[w];
  if (irregular) return irregular;
  if (NOT_PLURAL.has(w)) return w;
  if (/(is|us|ss|as)$/.test(w)) return w;
  if (w.endsWith("ies") && w.length > 4) return w.slice(0, -3) + "y";
  if (/(uses|sses)$/.test(w)) return w.slice(0, -2);
  if (/(xes|zes|ches|shes)$/.test(w)) return w.slice(0, -2);
  if (w.endsWith("s")) return w.slice(0, -1);
  return w;
}

export function normalize(input: string): string {
  let s = input.normalize("NFKD").toLowerCase();
  s = s.replace(/[̀-ͯ]/g, "");
  s = s.replace(/[αβγδεκλμσω]/g, (c) => ` ${GREEK[c]} `);
  s = s.replace(/&/g, " and ");
  s = s.replace(/['’]/g, "");
  s = s.replace(/[^a-z0-9]+/g, " ").trim();
  s = s.replace(/^(a|an|the)\s+/, "");
  if (!s) return "";
  return s
    .split(" ")
    .map(singularizeWord)
    .join(" ");
}

export function damerauLevenshtein(a: string, b: string, max = Infinity): number {
  if (a === b) return 0;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > max) return max + 1;
  if (la === 0) return lb;
  if (lb === 0) return la;

  let prevPrev = new Array<number>(lb + 1).fill(0);
  let prev = Array.from({ length: lb + 1 }, (_, j) => j);
  let cur = new Array<number>(lb + 1).fill(0);

  for (let i = 1; i <= la; i++) {
    cur[0] = i;
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, prevPrev[j - 2] + 1);
      }
      cur[j] = v;
    }
    [prevPrev, prev, cur] = [prev, cur, prevPrev];
  }
  return prev[lb] > max ? max + 1 : prev[lb];
}

export const CONFUSABLE_TERMS: readonly string[] = [
  "mitosis", "meiosis", "miosis",
  "adenine", "guanine", "adenosine", "guanosine",
  "thymine", "thiamine", "thymidine", "cytosine", "cytokine", "cytokinin",
  "sucrose", "sucrase", "maltose", "maltase", "lactose", "lactase", "glucose",
  "fructose", "galactose", "ribose", "deoxyribose", "cellulose", "cellulase",
  "amylose", "amylase", "lipase", "protease", "peptidase", "nuclease",
  "glycogen", "glucagon", "glycerol", "glycerate", "glycolysis", "glycogenesis",
  "glycogenolysis", "gluconeogenesis",
  "nitrate", "nitrite", "nitride", "sulfate", "sulfite", "phosphate", "phosphite",
  "hypertonic", "hypotonic", "isotonic", "hyperglycemia", "hypoglycemia",
  "hyperthermia", "hypothermia",
  "endocytosis", "exocytosis", "phagocytosis", "pinocytosis",
  "endotherm", "ectotherm", "endothermic", "exothermic", "endergonic", "exergonic",
  "anabolism", "catabolism", "anabolic", "catabolic",
  "afferent", "efferent", "ileum", "ilium", "ureter", "urethra",
  "haploid", "diploid", "triploid", "polyploid", "homozygous", "heterozygous",
  "prokaryote", "eukaryote", "prokaryotic", "eukaryotic",
  "autotroph", "heterotroph", "autotrophic", "heterotrophic",
  "xylem", "phloem", "systole", "diastole", "systolic", "diastolic",
  "transcription", "translation", "translocation", "transpiration", "transduction",
  "transformation", "transfusion", "transfection",
  "phenotype", "genotype", "karyotype", "homologous", "analogous", "allele", "allelic",
  "dendrite", "axon", "exon", "intron", "codon", "anticodon",
  "neuron", "nephron", "neutron",
  "ligase", "lipase", "kinase", "helicase", "primase", "polymerase", "isomerase",
  "auxin", "toxin", "oxytocin", "insulin", "inulin",
  "estrogen", "androgen", "progesterone", "testosterone",
  "pepsin", "pepsinogen", "trypsin", "trypsinogen",
  "chlorophyll", "chloroplast", "chromoplast", "chromosome", "chromatid", "chromatin",
  "centromere", "centrosome", "centriole", "ribosome", "lysosome", "peroxisome",
  "plasmid", "plastid", "plasmodesma",
  "sympatric", "allopatric", "parapatric", "symbiosis", "synapsis", "synapse",
  "mutualism", "parasitism", "commensalism",
  "hydrophilic", "hydrophobic", "hydrolysis", "dialysis", "analysis", "lysis",
  "osmosis", "diffusion", "infusion",
  "aerobic", "anaerobic", "abiotic", "biotic", "antibiotic", "antibody", "antigen",
  "antigenic",
  "pathogen", "pathogenic", "allergen", "carcinogen", "mutagen",
  "cortex", "cortisol", "cortisone", "medulla",
  "vein", "venule", "arteriole", "artery", "capillary",
  "starch", "stomach", "stoma", "stroma", "stamen", "stigma",
  "sepal", "petal", "pistil",
  "cohesion", "adhesion",
  "isomer", "polymer", "monomer", "dimer", "trimer",
  "monocot", "dicot", "monosaccharide", "disaccharide", "polysaccharide",
  "monohybrid", "dihybrid",
  "in situ conservation", "ex situ conservation", "prezygotic", "postzygotic",
  "interspecific competition", "intraspecific competition", "interspecific", "intraspecific",
  "intrasexual selection", "intersexual selection", "intrasexual", "intersexual",
  "hyperpolarization", "depolarization", "repolarization",
  "inspiration", "expiration", "inhalation", "exhalation",
  "agonist", "antagonist", "vasodilation", "vasoconstriction",
  "atp", "adp", "amp", "nad", "nadh", "nadp", "nadph", "fad", "fadh", "dna", "rna",
];

export const FUZZY_MIN_LENGTH = 5;
export const EXACT_ONLY_MAX_LENGTH = 4;

export function maxDistanceFor(len: number): number {
  if (len < FUZZY_MIN_LENGTH) return 0;
  return len <= 8 ? 1 : 2;
}

interface Form {
  key: string;
  answer: AnswerEntry;
  fuzzy: boolean;
}

function formsOf(answers: readonly AnswerEntry[]): Form[] {
  const out: Form[] = [];
  for (const a of answers) {
    const add = (text: string, exact: boolean) => {
      const key = normalize(text);
      if (!key) return;
      const fuzzy = !exact && !a.exactOnly && key.replace(/ /g, "").length > EXACT_ONLY_MAX_LENGTH;
      out.push({ key, answer: a, fuzzy });
    };
    add(a.canonical, false);
    for (const al of a.aliases ?? []) add(al, false);
    for (const al of a.exactAliases ?? []) add(al, true);
  }
  return out;
}

const NO_MATCH = (reason: MatchReason): MatchResult => ({ matched: false, wasFuzzy: false, reason });

export function matchAnswer(
  input: string,
  answers: readonly AnswerEntry[],
  options: MatchOptions = {},
): MatchResult {
  const key = normalize(input);
  if (!key) return NO_MATCH("empty");

  const forms = formsOf(answers);

  const exact = forms.find((f) => f.key === key);
  if (exact) {
    return {
      matched: true,
      canonicalId: exact.answer.id,
      canonical: exact.answer.canonical,
      wasFuzzy: false,
      reason: "exact",
      distance: 0,
    };
  }

  const nearMissKeys = (options.nearMisses ?? []).map(normalize).filter(Boolean);
  if (nearMissKeys.includes(key)) return NO_MATCH("near-miss");

  const compactLen = key.replace(/ /g, "").length;
  const maxD = maxDistanceFor(compactLen);
  if (maxD === 0) return NO_MATCH("no-match");

  let best = Infinity;
  let bestAnswers = new Set<AnswerEntry>();
  let bestForm: Form | undefined;
  for (const f of forms) {
    if (!f.fuzzy) continue;
    const d = damerauLevenshtein(key, f.key, maxD);
    if (d > maxD) continue;
    if (d < best) {
      best = d;
      bestAnswers = new Set([f.answer]);
      bestForm = f;
    } else if (d === best) {
      bestAnswers.add(f.answer);
    }
  }
  if (!bestForm) return NO_MATCH("no-match");
  if (bestAnswers.size !== 1) return NO_MATCH("no-match");

  if (nearMissKeys.some((nm) => damerauLevenshtein(key, nm, best) <= best)) {
    return NO_MATCH("near-miss");
  }

  const ownKeys = new Set(forms.filter((f) => f.answer === bestForm!.answer).map((f) => f.key));
  const lexicon = options.lexicon ?? CONFUSABLE_TERMS;
  for (const term of lexicon) {
    const tk = normalize(term);
    if (!tk || ownKeys.has(tk)) continue;
    if (damerauLevenshtein(key, tk, best) <= best) return NO_MATCH("near-miss");
  }

  return {
    matched: true,
    canonicalId: bestForm.answer.id,
    canonical: bestForm.answer.canonical,
    wasFuzzy: true,
    reason: "fuzzy",
    distance: best,
  };
}

export function matchSingle(
  input: string,
  answer: Omit<AnswerEntry, "id"> & { id?: string },
  options: MatchOptions = {},
): MatchResult {
  return matchAnswer(input, [{ id: answer.id ?? "answer", ...answer }], options);
}
