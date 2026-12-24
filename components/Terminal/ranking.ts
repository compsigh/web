import { defaultFilter } from "cmdk"

import type { SearchEntry, SearchSection } from "@/functions/search"

type RankedSection = Exclude<SearchSection, "Pages">

/**
 * How much each section's best match counts when ordering sections, so a slightly better event match doesn't outrank a community post or doc.
 * Also breaks ties, in this order.
 */
export const SECTION_WEIGHTS: Record<RankedSection, number> = {
  Community: 1,
  Docs: 0.9,
  Events: 0.8
}

/**
 * Below this, a fuzzy title match is letters scattered across the title (e.g. "cue" in "Current and past leadership teams"), so it's ignored.
 */
const MINIMUM_TITLE_SCORE = 0.2

/**
 * Fuzzy-match against a link's title, falling back to a plain substring match against its description, so long descriptions don't fuzzy-match nearly every query.
 */
export function score(
  link: { title: string; description?: string },
  query: string
) {
  const titleScore = defaultFilter(link.title, query)
  if (titleScore >= MINIMUM_TITLE_SCORE) return titleScore

  const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
  const description = (link.description ?? "").toLowerCase()
  if (terms.length && terms.every((term) => description.includes(term)))
    return 0.01

  return 0
}

/**
 * Keep the links matching `query`, best match first. Equal scores keep their original order.
 */
export function rankLinks<T extends { title: string; description?: string }>(
  links: T[],
  query: string
) {
  return links
    .map((link) => ({ link, score: score(link, query) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
}

/**
 * Group the indexed entries matching `query` by section, ordering sections by their weighted best match.
 */
export function rankSections(entries: SearchEntry[], query: string) {
  const sections = Object.keys(SECTION_WEIGHTS) as RankedSection[]
  return sections
    .map((section) => {
      const ranked = rankLinks(
        entries.filter((entry) => entry.section === section),
        query
      )
      const best = ranked[0]?.score ?? 0
      return {
        section,
        entries: ranked.map(({ link }) => link),
        weightedScore: best * SECTION_WEIGHTS[section]
      }
    })
    .filter(({ entries }) => entries.length > 0)
    .sort((a, b) => b.weightedScore - a.weightedScore)
}
