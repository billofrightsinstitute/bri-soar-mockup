export type BriGopoUnitId = "unit1" | "unit6";

export interface BriGopoUnit {
  id: BriGopoUnitId;
  /** Full line shown in UI */
  title: string;
  /** File in `/public` */
  coverSrc: string;
  /** e.g. "6 Lessons · 24 Activities · 7 Essays" */
  statsSummary: string;
  /** Unit framing question */
  essentialQuestion: string;
}

export const BRI_GOPO_UNITS: BriGopoUnit[] = [
  {
    id: "unit1",
    title: "Unit 1: Foundation of American Self-Government",
    coverSrc: "/GoPo-Unit-1.png",
    statsSummary: "6 Lessons · 24 Activities · 7 Essays",
    essentialQuestion:
      "How does the structure of government influence the process of lawmaking and reflect the will of the people?",
  },
  {
    id: "unit6",
    title: "Unit 6: Political Participation and Elections",
    coverSrc: "/Unit-6-GoPo.png",
    statsSummary: "17 Lessons · 31 Activities · 9 Essays",
    essentialQuestion:
      "How do we work through existing civic and political institutions to achieve a healthy civic society?",
  },
];

export function gopoUnitLabel(id: BriGopoUnitId): string {
  return BRI_GOPO_UNITS.find((u) => u.id === id)?.title ?? id;
}
