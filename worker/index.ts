import { handleAccount, isAccountPath, reply } from "./account";
import { handleSaves, isSavesPath } from "./saves";
import { handleSharePage, isSharePath } from "./sharePage";

// Only /api/* and /s/* reach the Worker (see run_worker_first); everything else is a static asset.
export default {
  async fetch(request, env) {
    const { origin, pathname } = new URL(request.url);
    if (request.method !== "GET" && request.headers.get("Origin") !== origin) {
      return reply(403, { error: "Cross-site request refused." });
    }
    if (isAccountPath(pathname)) return handleAccount(request, env);
    if (isSavesPath(pathname)) return handleSaves(request, env);
    if (isSharePath(pathname)) return handleSharePage(request, env);
    if (!pathname.startsWith("/api")) return env.ASSETS.fetch(request);

    const path = pathname.replace(/^\/api\/?/, "");

    let response = await fetch(`${env.API_URL}${path}`, {
      cf: {
        cacheTtl: 1 * 60 * 60, // 1 hour,
        cacheEverything: true,
      },
    });

    response = new Response(response.body, response);
    response.headers.set("Cache-Control", "max-age=1500");

    return response;
  },
} satisfies ExportedHandler<Env>;
