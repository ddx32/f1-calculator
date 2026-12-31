import { useState } from "react";

import { css } from "../../../styled-system/css";
import { hint } from "../../components/ui/formStyles";
import { SERVICE_ICONS } from "./serviceIcons";

type Props = {
  url: string;
  title: string;
  image: { file: File; url: string };
};

type Site = {
  name: string;
  icon: string;
  color: string;
  getHref: (url: string, title: string) => string;
};

const withParams = (base: string, params: Record<string, string>) =>
  `${base}?${new URLSearchParams(params)}`;

/** Sites that open a draft post with the link in it. */
const SITES: Site[] = [
  {
    name: "X",
    icon: SERVICE_ICONS.x,
    color: "#000000",
    getHref: (url, title) =>
      withParams("https://x.com/intent/post", { text: title, url }),
  },
  {
    name: "Threads",
    icon: SERVICE_ICONS.threads,
    color: "#000000",
    getHref: (url, title) =>
      withParams("https://www.threads.com/intent/post", { text: title, url }),
  },
  {
    name: "Bluesky",
    icon: SERVICE_ICONS.bluesky,
    color: "#1185FE",
    getHref: (url, title) =>
      withParams("https://bsky.app/intent/compose", {
        text: `${title} ${url}`,
      }),
  },
  {
    name: "Facebook",
    icon: SERVICE_ICONS.facebook,
    color: "#0866FF",
    getHref: (url) =>
      withParams("https://www.facebook.com/sharer/sharer.php", { u: url }),
  },
  {
    name: "WhatsApp",
    icon: SERVICE_ICONS.whatsapp,
    color: "#25D366",
    getHref: (url, title) =>
      withParams("https://wa.me/", { text: `${title} ${url}` }),
  },
  {
    name: "Reddit",
    icon: SERVICE_ICONS.reddit,
    color: "#FF4500",
    getHref: (url, title) =>
      withParams("https://www.reddit.com/submit", { url, title }),
  },
];

const target = css({
  display: "grid",
  justifyItems: "center",
  gap: "0.35rem",
  padding: "0.4rem 0",
  backgroundColor: "transparent",
  border: "none",
  fontSize: "0.8rem",
  _hover: { backgroundColor: "midGray" },
});

function ServiceIcon({
  path,
  background,
}: {
  path: string;
  background: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={css({
        display: "grid",
        placeItems: "center",
        width: "3rem",
        height: "3rem",
        borderRadius: "50%",
        border: "1px solid token(colors.lightGray)",
      })}
      style={{ background }}
    >
      <svg
        viewBox="0 0 24 24"
        fill="#FFFFFF"
        className={css({ width: "1.4rem", height: "1.4rem" })}
      >
        <path d={path} />
      </svg>
    </span>
  );
}

export function ShareTargets({ url, title, image }: Props) {
  const [message, setMessage] = useState<string>();
  const files = [image.file];
  const canShareFiles = navigator.canShare?.({ files }) ?? false;

  const share = async (data: ShareData) => {
    try {
      await navigator.share(data);
    } catch {
      // The user closed the share sheet.
    }
  };

  // Instagram can't be opened with a draft from the web. On phones the share
  // sheet passes it the image; it ignores shares that also carry a link.
  const shareToInstagram = () => {
    if (canShareFiles && window.matchMedia("(pointer: coarse)").matches) {
      setMessage("Choose Instagram in the share menu.");
      share({ files });
      return;
    }
    const link = document.createElement("a");
    link.href = image.url;
    link.download = image.file.name;
    link.click();
    setMessage("Image downloaded. Add it to a new post or story on Instagram.");
  };

  return (
    <>
      <div
        className={css({
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: "0.25rem",
        })}
      >
        <button type="button" className={target} onClick={shareToInstagram}>
          <ServiceIcon
            path={SERVICE_ICONS.instagram}
            background="linear-gradient(45deg, #FEDA75, #FA7E1E 25%, #D62976 50%, #962FBF 75%, #4F5BD5)"
          />
          Instagram
        </button>
        {SITES.map(({ name, icon, color, getHref }) => (
          <a
            key={name}
            className={target}
            href={getHref(url, title)}
            target="_blank"
            rel="noreferrer"
          >
            <ServiceIcon path={icon} background={color} />
            {name}
          </a>
        ))}
        {canShareFiles && (
          <button
            type="button"
            className={target}
            onClick={() => share({ files, title, url })}
          >
            <ServiceIcon
              path="M5 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"
              background="transparent"
            />
            More
          </button>
        )}
      </div>
      <p role="status" className={hint}>
        {message}
      </p>
    </>
  );
}
