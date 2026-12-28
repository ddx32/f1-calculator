import { useEffect, useRef, useState } from "react";

import { css } from "../../../styled-system/css";
import {
  drawShareImage,
  SHARE_FORMATS,
  SHARE_STYLES,
  ShareFormat,
  ShareImageData,
  ShareStyle,
} from "../../services/shareImage";
import { hint, stack } from "./formStyles";
import { ShareLink } from "./ShareLink";
import { ShareTargets } from "./ShareTargets";

const formats = Object.keys(SHARE_FORMATS) as ShareFormat[];
const styles = Object.keys(SHARE_STYLES) as ShareStyle[];

type Image = { file: File; url: string };

async function createImage(
  format: ShareFormat,
  style: ShareStyle,
  data: ShareImageData,
): Promise<Image> {
  const canvas = await drawShareImage(format, style, data);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve),
  );
  if (!blob) throw new Error("Canvas export failed");
  const file = new File([blob], `f1-prediction-${format}-${style}.png`, {
    type: "image/png",
  });
  return { file, url: URL.createObjectURL(file) };
}

const arrow = css({
  position: "absolute",
  top: "50%",
  transform: "translateY(-50%)",
  width: "2.5rem",
  height: "2.5rem",
  backgroundColor: "midGray",
  border: "1px solid token(colors.lightGray)",
  fontSize: "1.25rem",
  lineHeight: 1,
  _hover: { backgroundColor: "lightGray" },
  _disabled: { opacity: 0.3, cursor: "default" },
});

/** Swipe, scroll or use the arrows to choose a format. */
function FormatGallery({
  images,
  title,
  index,
  onIndexChange,
}: {
  images: Image[];
  title: string;
  index: number;
  onIndexChange: (index: number) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);

  const goTo = (next: number) => {
    onIndexChange(next);
    const element = scroller.current;
    element?.scrollTo?.({ left: next * element.clientWidth });
  };

  return (
    <div
      role="group"
      aria-label="Image format"
      className={css({ width: "100%" })}
    >
      <div className={css({ position: "relative" })}>
        <div
          ref={scroller}
          tabIndex={-1}
          onScroll={({ currentTarget: { scrollLeft, clientWidth } }) => {
            if (clientWidth)
              onIndexChange(Math.round(scrollLeft / clientWidth));
          }}
          className={css({
            display: "flex",
            overflowX: "auto",
            scrollSnapType: "x mandatory",
            scrollBehavior: "smooth",
            scrollbarWidth: "none",
            _motionReduce: { scrollBehavior: "auto" },
          })}
        >
          {images.map((image, position) => (
            <div
              key={formats[position]}
              className={css({
                flex: "0 0 100%",
                display: "grid",
                placeItems: "center",
                height: "20rem",
                scrollSnapAlign: "center",
                scrollSnapStop: "always",
              })}
            >
              <img
                src={image.url}
                alt={`${SHARE_FORMATS[formats[position]].label} image: ${title}`}
                className={css({
                  maxWidth: "calc(100% - 6rem)",
                  maxHeight: "20rem",
                })}
              />
            </div>
          ))}
        </div>
        <button
          type="button"
          aria-label="Previous format"
          className={arrow}
          style={{ left: 0 }}
          disabled={index === 0}
          onClick={() => goTo(index - 1)}
        >
          ‹
        </button>
        <button
          type="button"
          aria-label="Next format"
          className={arrow}
          style={{ right: 0 }}
          disabled={index === images.length - 1}
          onClick={() => goTo(index + 1)}
        >
          ›
        </button>
      </div>
      <p
        aria-live="polite"
        className={css({ marginTop: "0.5rem", textAlign: "center" })}
      >
        {SHARE_FORMATS[formats[index]].label}{" "}
        <span className={hint}>
          {index + 1} of {images.length}
        </span>
      </p>
    </div>
  );
}

function StylePicker({
  value,
  onChange,
}: {
  value: ShareStyle;
  onChange: (style: ShareStyle) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Image style"
      className={css({
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: "0.5rem",
        width: "100%",
      })}
    >
      {styles.map((style) => (
        <button
          key={style}
          type="button"
          aria-pressed={style === value}
          onClick={() => onChange(style)}
          className={css({
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            padding: "0.4rem 0.6rem",
            backgroundColor: "transparent",
            border: "1px solid token(colors.lightGray)",
            fontSize: "0.9rem",
            _hover: { borderColor: "thinGray" },
            "&[aria-pressed=true]": {
              borderColor: "gold",
              backgroundColor: "midGray",
            },
          })}
        >
          <span
            aria-hidden="true"
            className={css({ width: "1.25rem", height: "1.25rem" })}
            style={{ background: SHARE_STYLES[style].swatch }}
          />
          {SHARE_STYLES[style].label}
        </button>
      ))}
    </div>
  );
}

type Props = {
  id: string;
  /** Keep the same object between renders: a new one redraws the images. */
  data: ShareImageData;
};

export function SharePanel({ id, data }: Props) {
  const [style, setStyle] = useState<ShareStyle>("tower");
  const [index, setIndex] = useState(0);
  /** undefined: drawing for the first time; null: failed. */
  const [images, setImages] = useState<Image[] | null>();

  useEffect(() => {
    let isCurrent = true;
    let created: Image[] = [];
    const revoke = () =>
      created.forEach((image) => URL.revokeObjectURL(image.url));

    Promise.all(formats.map((format) => createImage(format, style, data))).then(
      (result) => {
        created = result;
        if (isCurrent) setImages(result);
        else revoke();
      },
      () => isCurrent && setImages(null),
    );
    return () => {
      isCurrent = false;
      revoke();
    };
  }, [style, data]);

  return (
    <div className={stack}>
      {images === null ? (
        <p role="alert">Your browser couldn&apos;t create the images.</p>
      ) : images ? (
        <>
          <FormatGallery
            images={images}
            title={data.title}
            index={index}
            onIndexChange={setIndex}
          />
          <StylePicker value={style} onChange={setStyle} />
          <ShareTargets
            url={`${window.location.origin}/s/${id}`}
            title={data.title}
            image={images[index]}
          />
        </>
      ) : (
        <p className={hint}>Drawing the images…</p>
      )}
      <ShareLink id={id} />
    </div>
  );
}
