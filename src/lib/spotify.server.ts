/**
 * Spotify Web API client (server only) using the Authorization Code refresh-token
 * flow. Needs SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET and SPOTIFY_REFRESH_TOKEN
 * (run `npm run spotify:auth` once to obtain the refresh token).
 */

export type TimeRange = "short_term" | "medium_term";

export interface SpotifyTrack {
  title: string;
  artists: string;
  album: string;
  image: string | null;
  url: string;
}

export interface SpotifyArtist {
  name: string;
  image: string | null;
  url: string;
}

export interface SpotifyData {
  configured: boolean;
  range: TimeRange;
  nowPlaying: { isPlaying: boolean; track: SpotifyTrack } | null;
  recent: { track: SpotifyTrack; playedAt: string } | null;
  topTracks: SpotifyTrack[];
  topArtists: SpotifyArtist[];
  error?: string;
}

/* ── Minimal shapes of the Spotify responses we read ─────────────────────── */
interface ApiImage {
  url: string;
  width: number | null;
}
interface ApiTrack {
  name: string;
  artists: Array<{ name: string }>;
  album: { name: string; images: ApiImage[] };
  external_urls: { spotify: string };
}
interface ApiArtist {
  name: string;
  images: ApiImage[];
  external_urls: { spotify: string };
}

const TOKEN_URL = "https://accounts.spotify.com/api/token";
const API = "https://api.spotify.com/v1";

let cachedToken: { value: string; expiresAt: number } | null = null;

export function isConfigured(): boolean {
  return Boolean(process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET && process.env.SPOTIFY_REFRESH_TOKEN);
}

async function accessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 30_000) return cachedToken.value;
  const basic = Buffer.from(`${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`).toString("base64");
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: process.env.SPOTIFY_REFRESH_TOKEN ?? "" }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Spotify token refresh failed (${response.status})`);
  const json = (await response.json()) as { access_token: string; expires_in: number };
  cachedToken = { value: json.access_token, expiresAt: Date.now() + json.expires_in * 1000 };
  return json.access_token;
}

async function api<T>(path: string, token: string): Promise<T | null> {
  const response = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (response.status === 204) return null; // nothing playing
  if (!response.ok) throw new Error(`Spotify ${path} failed (${response.status})`);
  return (await response.json()) as T;
}

/** Smallest image that is still at least `min` px wide (falls back to the largest). */
function pickImage(images: ApiImage[], min = 160): string | null {
  if (!images.length) return null;
  const sorted = [...images].sort((a, b) => (a.width ?? 0) - (b.width ?? 0));
  return (sorted.find((image) => (image.width ?? 0) >= min) ?? sorted[sorted.length - 1]).url;
}

export function toTrack(track: ApiTrack): SpotifyTrack {
  return {
    title: track.name,
    artists: track.artists.map((artist) => artist.name).join(", "),
    album: track.album.name,
    image: pickImage(track.album.images),
    url: track.external_urls.spotify,
  };
}

export function toArtist(artist: ApiArtist): SpotifyArtist {
  return { name: artist.name, image: pickImage(artist.images), url: artist.external_urls.spotify };
}

export async function getSpotifyData(range: TimeRange): Promise<SpotifyData> {
  const empty: SpotifyData = { configured: false, range, nowPlaying: null, recent: null, topTracks: [], topArtists: [] };
  if (!isConfigured()) return empty;

  try {
    const token = await accessToken();
    const [current, recent, tracks, artists] = await Promise.all([
      api<{ is_playing: boolean; currently_playing_type: string; item: ApiTrack | null }>("/me/player/currently-playing", token),
      api<{ items: Array<{ track: ApiTrack; played_at: string }> }>("/me/player/recently-played?limit=1", token),
      api<{ items: ApiTrack[] }>(`/me/top/tracks?time_range=${range}&limit=5`, token),
      api<{ items: ApiArtist[] }>(`/me/top/artists?time_range=${range}&limit=5`, token),
    ]);

    const playing = current?.item && current.currently_playing_type === "track" ? current : null;
    const last = recent?.items[0];

    return {
      configured: true,
      range,
      nowPlaying: playing?.item ? { isPlaying: playing.is_playing, track: toTrack(playing.item) } : null,
      recent: last ? { track: toTrack(last.track), playedAt: last.played_at } : null,
      topTracks: (tracks?.items ?? []).map(toTrack),
      topArtists: (artists?.items ?? []).map(toArtist),
    };
  } catch (error) {
    return { ...empty, configured: true, error: error instanceof Error ? error.message : "Spotify request failed" };
  }
}
