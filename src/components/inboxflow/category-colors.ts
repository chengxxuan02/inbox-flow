import type { SmartCategory } from "@/lib/smart-inbox";

export type ChartCategory = Exclude<SmartCategory, "important">;

/** The chart colour variable for each category, the same on every chart. */
export const categoryColorVar: Record<ChartCategory, string> = {
  work: "--chart-1",
  newsletters: "--chart-2",
  personal: "--chart-3",
  promotions: "--chart-4",
  finance: "--chart-5",
  jobs: "--chart-6",
  travel: "--chart-7",
  low: "--chart-8",
};

export const chartCategories = Object.keys(categoryColorVar) as ChartCategory[];
