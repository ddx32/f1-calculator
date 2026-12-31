import { handleAccount, isAccountPath } from "./account";
import { reply } from "./http";
import { handleSaves, isSavesPath } from "./saves";
import { handleSharePage, isSharePath } from "./sharePage";

// Only /api/* and /s/* reach the Worker (see run_worker_first); everything else is a static asset.
export default {
  async fetch(request, env) {
    const { origin, pathname } = new URL(request.url);
    const isRead = request.method === "GET" || request.method === "HEAD";
    if (!isRead && request.headers.get("Origin") !== origin) {
      return reply(403, { error: "Cross-site request refused." });
    }
    if (isAccountPath(pathname)) return handleAccount(request, env);
    if (isSavesPath(pathname)) return handleSaves(request, env);
    if (isSharePath(pathname)) return handleSharePage(request, env);
    if (!pathname.startsWith("/api")) return env.ASSETS.fetch(request);

    const path = pathname.replace(/^\/api\/?/, "");

    let response = await fetch(`${env.API_URL}${path}`, {
      cf: {
        cacheEverything: true,
        // An hour, but never keep a failure: -1 means don't cache.
        cacheTtlByStatus: { "200-299": 60 * 60, "400-599": -1 },
      },
    });

    response = new Response(response.body, response);
    response.headers.set(
      "Cache-Control",
      response.ok ? "max-age=1500" : "no-store",
    );

    return response;
  },
} satisfies ExportedHandler<Env>;
