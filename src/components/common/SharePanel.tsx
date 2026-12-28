import { useEffect, useState } from "react";

import { css } from "../../../styled-system/css";
import {
  drawShareImage,
  SHARE_FORMATS,
  ShareFormat,
  ShareImageData,
} from "../../services/shareImage";
import { button, hint, stack } from "./formStyles";
import { ShareLink } from "./ShareLink";

const formats = Object.keys(SHARE_FORMATS) as ShareFormat[];

type Props = {
  id: string;
  /** Keep the same object between renders: a new one redraws the image. */
  data: ShareImageData;
};

export function SharePanel({ id, data }: Props) {
  const [format, setFormat] = useState<ShareFormat>("landscape");
  /** undefined: drawing; null: failed. */
  const [image, setImage] = useState<{ file: File; url: string } | null>();

  useEffect(() => {
    let url: string | undefined;
    let isCurrent = true;
    const draw = async () => {
      const canvas = await drawShareImage(format, data);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve),
      );
      if (!blob) throw new Error("Canvas export failed");
      if (!isCurrent) return;
      const file = new File([blob], `f1-prediction-${format}.png`, {
        type: "image/png",
      });
      url = URL.createObjectURL(file);
      setImage({ file, url });
    };
    draw().catch(() => isCurrent && setImage(null));

    return () => {
      isCurrent = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [format, data]);

  const shareData = image && {
    files: [image.file],
    title: data.title,
    url: `${window.location.origin}/s/${id}`,
  };
  const canShare = shareData && navigator.canShare?.(shareData);
  const { width, height } = SHARE_FORMATS[format];

  return (
    <div className={stack}>
      <ShareLink id={id} />
      <fieldset
        className={css({ display: "flex", flexWrap: "wrap", gap: "0 1rem" })}
      >
        <legend className={hint}>Image for social media</legend>
        {formats.map((option) => (
          <label key={option}>
            <input
              type="radio"
              name="share-format"
              checked={option === format}
              onChange={() => {
                setImage(undefined);
                setFormat(option);
              }}
            />{" "}
            {SHARE_FORMATS[option].label}
          </label>
        ))}
      </fieldset>
      {image === null ? (
        <p role="alert">Your browser couldn&apos;t create the image.</p>
      ) : (
        <div
          className={css({ backgroundColor: "black" })}
          style={{
            width: `min(100%, ${(15 * width) / height}rem)`,
            aspectRatio: `${width} / ${height}`,
          }}
        >
          {image && (
            <img
              src={image.url}
              alt={`${SHARE_FORMATS[format].label} image: ${data.title}`}
              className={css({ width: "100%" })}
            />
          )}
        </div>
      )}
      {image && (
        <div
          className={css({ display: "flex", flexWrap: "wrap", gap: "0.5rem" })}
        >
          <a className={button} href={image.url} download={image.file.name}>
            Download image
          </a>
          {canShare && (
            <button
              type="button"
              className={button}
              onClick={() =>
                // Rejects when the user closes the share sheet.
                navigator.share(shareData).catch(() => {})
              }
            >
              Share…
            </button>
          )}
        </div>
      )}
    </div>
  );
}
