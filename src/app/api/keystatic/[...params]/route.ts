import { makeRouteHandler } from "@keystatic/next/route-handler";

import config from "../../../../../keystatic.config";

/** Keystatic API: local file writes in development, GitHub OAuth + commits in production. */
export const { GET, POST } = makeRouteHandler({ config });
