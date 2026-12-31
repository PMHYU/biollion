export interface CreatureInfo {
  id: string;
  name: string;
  latin: string;
  unlockStreak: number;
  depth: number;
  fact: string;
  syllabus: string;
}

export const CREATURES: readonly CreatureInfo[] = [
  {
    id: "diatom",
    name: "Diatom",
    latin: "Bacillariophyceae",
    unlockStreak: 1,
    depth: 30,
    syllabus: "B4.2 · C4.2",
    fact: "Single-celled algae inside a glass-like shell of silica called a frustule. Diatoms carry out roughly a fifth of all photosynthesis on Earth, producing oxygen and fixing carbon at the base of ocean food chains.",
  },
  {
    id: "copepod",
    name: "Copepod",
    latin: "Copepoda",
    unlockStreak: 3,
    depth: 160,
    syllabus: "C4.2",
    fact: "Tiny crustaceans that are among the most numerous animals on the planet. As primary consumers they graze on phytoplankton and are eaten by fish, passing energy up the food chain, losing most of it as heat from respiration at each step.",
  },
  {
    id: "comb-jelly",
    name: "Comb jelly",
    latin: "Ctenophora",
    unlockStreak: 7,
    depth: 700,
    syllabus: "B3.3 · A3.1",
    fact: "Comb jellies swim by beating eight rows of fused cilia, the largest animals to move this way. The rainbow shimmer is light scattering off the beating combs; many species can also make their own light (bioluminescence).",
  },
  {
    id: "anglerfish",
    name: "Anglerfish",
    latin: "Lophiiformes",
    unlockStreak: 14,
    depth: 2200,
    syllabus: "B4.1",
    fact: "Mates are rare in the deep, so in some species the tiny male fuses permanently to the female and shares her blood supply (sexual parasitism). Her glowing lure is lit by symbiotic bioluminescent bacteria.",
  },
  {
    id: "vampire-squid",
    name: "Vampire squid",
    latin: "Vampyroteuthis infernalis",
    unlockStreak: 30,
    depth: 900,
    syllabus: "B3.1 · B4.1",
    fact: "Lives in the oxygen minimum zone where few animals survive. Its blue, copper-based haemocyanin binds oxygen efficiently at very low concentrations, and its very low metabolic rate means it needs little oxygen.",
  },
  {
    id: "tardigrade",
    name: "Tardigrade",
    latin: "Tardigrada",
    unlockStreak: 60,
    depth: 4300,
    syllabus: "B4.1",
    fact: "In cryptobiosis a tardigrade loses almost all its water, curls into a 'tun' and suspends its metabolism. In this state it survives freezing, boiling, radiation and even the vacuum of space, helped by proteins that protect its DNA.",
  },
  {
    id: "tube-worm",
    name: "Giant tube worm",
    latin: "Riftia pachyptila",
    unlockStreak: 100,
    depth: 2500,
    syllabus: "B4.2 · C4.2",
    fact: "Has no mouth or gut. Chemosynthetic bacteria living inside it oxidise hydrogen sulfide from hydrothermal vents and fix carbon; its red plume's haemoglobin carries both oxygen and sulfide to them.",
  },
];

export const CREATURE_BY_ID = new Map(CREATURES.map((c) => [c.id, c]));
