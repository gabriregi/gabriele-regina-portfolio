#!/usr/bin/env node
/**
 * Get a Spotify refresh token in ~2 minutes (no dependencies).
 *
 *   1. Create an app at https://developer.spotify.com/dashboard
 *      Redirect URI: http://127.0.0.1:8888/callback   (Spotify no longer accepts "localhost")
 *   2. Put SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in .env.local
 *   3. npm run spotify:auth   → open the printed link, approve, copy the token it prints
 */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";

const PORT = 8888;
const REDIRECT_URI = `http://127.0.0.1:${PORT}/callback`;
const SCOPES = ["user-read-currently-playing", "user-read-recently-played", "user-top-read"];

// Minimal .env.local reader (does not override real environment variables).
if (existsSync(".env.local")) {
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2];
  }
}

const { SPOTIFY_CLIENT_ID: clientId, SPOTIFY_CLIENT_SECRET: clientSecret } = process.env;
if (!clientId || !clientSecret) {
  console.error("Missing SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET — add them to .env.local first.");
  process.exit(1);
}

const state = randomBytes(12).toString("hex");
const authorizeUrl = `https://accounts.spotify.com/authorize?${new URLSearchParams({
  response_type: "code",
  client_id: clientId,
  scope: SCOPES.join(" "),
  redirect_uri: REDIRECT_URI,
  state,
})}`;

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", REDIRECT_URI);
  if (url.pathname !== "/callback") {
    res.writeHead(404).end();
    return;
  }
  const code = url.searchParams.get("code");
  if (url.searchParams.get("state") !== state || !code) {
    res.writeHead(400, { "Content-Type": "text/plain" }).end(`Authorization failed: ${url.searchParams.get("error") ?? "state mismatch"}`);
    return;
  }

  try {
    const response = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: REDIRECT_URI }),
    });
    const json = await response.json();
    if (!response.ok || !json.refresh_token) throw new Error(json.error_description ?? json.error ?? response.statusText);

    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" }).end("Done — you can close this tab and go back to the terminal.");
    console.log("\nAdd this line to .env.local (and to your Vercel environment variables):\n");
    console.log(`SPOTIFY_REFRESH_TOKEN=${json.refresh_token}\n`);
  } catch (error) {
    res.writeHead(500, { "Content-Type": "text/plain" }).end("Token exchange failed — see the terminal.");
    console.error("Token exchange failed:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`\nOpen this link in your browser and approve access:\n\n${authorizeUrl}\n`);
  console.log(`Waiting for Spotify to redirect to ${REDIRECT_URI} …`);
});
