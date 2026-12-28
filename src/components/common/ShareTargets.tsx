import { useState } from "react";

import { css } from "../../../styled-system/css";
import { button, hint } from "./formStyles";

type Props = {
  url: string;
  title: string;
  image: { file: File; url: string };
};

/** Sites that open a draft post with the link in it. */
const SITES: [name: string, getHref: (url: string, title: string) => string][] =
  [
    [
      "X",
      (url, title) =>
        `https://x.com/intent/post?${new URLSearchParams({ text: title, url })}`,
    ],
    [
      "Threads",
      (url, title) =>
        `https://www.threads.com/intent/post?${new URLSearchParams({ text: title, url })}`,
    ],
    [
      "Bluesky",
      (url, title) =>
        `https://bsky.app/intent/compose?${new URLSearchParams({ text: `${title} ${url}` })}`,
    ],
    [
      "Facebook",
      (url) =>
        `https://www.facebook.com/sharer/sharer.php?${new URLSearchParams({ u: url })}`,
    ],
    [
      "WhatsApp",
      (url, title) =>
        `https://wa.me/?${new URLSearchParams({ text: `${title} ${url}` })}`,
    ],
    [
      "Reddit",
      (url, title) =>
        `https://www.reddit.com/submit?${new URLSearchParams({ url, title })}`,
    ],
  ];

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
    <div className={css({ width: "100%" })}>
      <p className={hint}>Share to</p>
      <div
        className={css({
          display: "flex",
          flexWrap: "wrap",
          gap: "0.5rem",
          marginTop: "0.3rem",
        })}
      >
        <button type="button" className={button} onClick={shareToInstagram}>
          Instagram
        </button>
        {SITES.map(([name, getHref]) => (
          <a
            key={name}
            className={button}
            href={getHref(url, title)}
            target="_blank"
            rel="noreferrer"
          >
            {name}
          </a>
        ))}
        {canShareFiles && (
          <button
            type="button"
            className={button}
            onClick={() => share({ files, title, url })}
          >
            More…
          </button>
        )}
        <a className={button} href={image.url} download={image.file.name}>
          Download image
        </a>
      </div>
      <p role="status" className={hint}>
        {message}
      </p>
    </div>
  );
}
