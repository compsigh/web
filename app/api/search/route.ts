import { buildSearchIndex } from "@/functions/search"

// Generated once at build time and served statically
export const dynamic = "force-static"

export async function GET() {
  const entries = await buildSearchIndex()
  return Response.json(entries)
}
