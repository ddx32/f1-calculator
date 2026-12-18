// Only /api/* reaches the Worker (see run_worker_first); everything else is a static asset.
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname.replace(/^\/api\/?/, "");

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
