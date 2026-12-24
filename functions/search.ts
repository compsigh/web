import path from "node:path"
import fs from "node:fs/promises"
import { parse as parseYaml } from "yaml"

import type { Frontmatter } from "@/app/[...slug]/page"

export type SearchSection = "Docs" | "Community" | "Events" | "More"

export type SearchEntry = {
  title: string
  description: string
  href: string
  section: SearchSection
  // UNIX time, in seconds; events use their start time, posts their post date
  date?: number
}

const APP_DIRECTORY = path.join(process.cwd(), "app")
const FRONTMATTER_PATTERN = /^---\r?\n([\s\S]*?)\r?\n---/

const sections: Record<string, SearchSection> = {
  docs: "Docs",
  community: "Community",
  events: "Events"
}

// Pages that aren't backed by Markdown, but should still be searchable
const extraEntries: SearchEntry[] = [
  {
    title: "Framework",
    description: "Documenting the mission & methods of compsigh leadership",
    href: "/docs/framework",
    section: "Docs"
  },
  {
    title: "Feedback",
    description: "Anonymous feedback for the compsigh leadership team",
    href: "/feedback",
    section: "More"
  }
]

/**
 * The `id` an event's entry on the events timeline has; keep in sync with `app/events/Event.tsx`.
 */
function getTimelineId(slug: string) {
  const [root, date, name] = slug.split("/")
  return root === "events" && date && name ? `${date}-${name}` : slug
}

async function readFrontmatter(filePath: string) {
  const fileContent = await fs.readFile(filePath, "utf8")
  const match = fileContent.match(FRONTMATTER_PATTERN)
  if (!match) return null
  return parseYaml(match[1]) as Frontmatter
}

/**
 * Build an index of every page on the site, for the Terminal to search through.
 * Mirrors the routing rules of `app/[...slug]/page.tsx`: frontmatter `slug` overrides the file's route, and events with a `link` don't get their own page. Those link to their entry on the events timeline instead, by the same ID `app/events/Event.tsx` gives it.
 */
export async function buildSearchIndex() {
  const files = (await fs.readdir(APP_DIRECTORY, { recursive: true }))
    .filter((file) => file.endsWith(".md"))
    .sort()

  const entries = await Promise.all(
    files.map(async (file): Promise<SearchEntry | null> => {
      const frontmatter = await readFrontmatter(path.join(APP_DIRECTORY, file))
      if (!frontmatter?.title) return null

      const segments = file.replace(/\.md$/, "").split(path.sep)
      const section = sections[segments[0]] ?? "More"
      const slug = frontmatter.slug ?? segments.join("/")
      const route = `/${slug}`

      const event = frontmatter.event_details
      if (event) {
        // Hidden events have no timeline entry to link to
        if (event.hide_on_timeline) return null
        return {
          title: frontmatter.title,
          description: frontmatter.description ?? "",
          href:
            event.link === undefined ? route : `/events#${getTimelineId(slug)}`,
          section,
          date: event.start
        }
      }

      return {
        title: frontmatter.title,
        description: frontmatter.description ?? "",
        href: route,
        section,
        date: frontmatter.post_date
      }
    })
  )

  return [...entries, ...extraEntries]
    .filter((entry): entry is SearchEntry => entry !== null)
    .sort((a, b) => (b.date ?? 0) - (a.date ?? 0))
}
