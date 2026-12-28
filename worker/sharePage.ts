import { reply } from "./account";

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

/** Tags for link previews. Unlisted pages stay out of search engines too. */
function previewTags(url: URL, title: string, hasImage: boolean) {
  const page = `${url.origin}${url.pathname}`;
  const og = {
    "og:type": "website",
    "og:site_name": "F1 Championship Calculator",
    "og:title": title,
    "og:description":
      "A fan's prediction for the Formula One season. See who wins the title, then make your own.",
    "og:url": page,
    ...(hasImage && {
      "og:image": `${page}/image.png`,
      "og:image:width": "1080",
      "og:image:height": "1080",
      "og:image:alt": `Projected standings: ${title}`,
    }),
  };
  return [
    `<meta name="robots" content="noindex">`,
    // The large card would crop a square image.
    `<meta name="twitter:card" content="summary">`,
    ...Object.entries(og).map(
      ([property, content]) =>
        `<meta property="${property}" content="${escapeHtml(content)}">`,
    ),
  ].join("");
}

async function serveImage(env: Env, id: string) {
  const image = await env.DB.prepare("SELECT image FROM saves WHERE id = ?")
    .bind(id)
    .first<string>("image");
  if (!image) return reply(404, { error: "Not found." });

  const binary = atob(image);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Response(bytes, {
    headers: {
      "Content-Type": "image/png",
      "X-Content-Type-Options": "nosniff",
      // Short enough that a deleted save's image goes away soon.
      "Cache-Control": "public, max-age=3600",
    },
  });
}

/** The app's page with the save's title and preview tags filled in. */
async function servePage(env: Env, url: URL, id: string) {
  const [asset, save] = await Promise.all([
    env.ASSETS.fetch(new URL("/", url)),
    env.DB.prepare(
      "SELECT title, image IS NOT NULL AS hasImage FROM saves WHERE id = ?",
    )
      .bind(id)
      .first<{ title: string; hasImage: number }>(),
  ]);
  const headers = new Headers(asset.headers);
  // They describe the unmodified file.
  headers.delete("ETag");
  headers.delete("Content-Length");

  let html = await asset.text();
  if (save) {
    const tags = previewTags(url, save.title, Boolean(save.hasImage));
    // Functions, because titles may contain replacement patterns like "$&".
    html = html
      .replace(
        /<title>.*?<\/title>/,
        () => `<title>${escapeHtml(save.title)}</title>`,
      )
      .replace("</head>", () => `${tags}</head>`);
  }
  return new Response(html, { status: save ? asset.status : 404, headers });
}

const SHARE_PATH = /^\/s\/([^/]+)(\/image\.png|\/)?$/;

export const isSharePath = (pathname: string) => SHARE_PATH.test(pathname);

export async function handleSharePage(request: Request, env: Env) {
  const url = new URL(request.url);
  const [, id, rest] = SHARE_PATH.exec(url.pathname)!;
  if (rest === "/image.png") return serveImage(env, id);
  url.pathname = `/s/${id}`;
  return servePage(env, url, id);
}
