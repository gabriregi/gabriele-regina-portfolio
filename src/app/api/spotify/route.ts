import { getSpotifyData, type TimeRange } from "@/lib/spotify.server";

/**
 * GET /api/spotify?range=short_term|medium_term
 * Cached at the edge for 60 s and served stale for up to 5 min while it revalidates.
 */
export async function GET(request: Request) {
  const param = new URL(request.url).searchParams.get("range");
  const range: TimeRange = param === "medium_term" ? "medium_term" : "short_term";
  const data = await getSpotifyData(range);

  return Response.json(data, {
    status: data.error ? 502 : 200,
    headers: {
      "Cache-Control": data.error
        ? "public, s-maxage=15, stale-while-revalidate=60"
        : "public, s-maxage=60, stale-while-revalidate=300",
    },
  });
}
