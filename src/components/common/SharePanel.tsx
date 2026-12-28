import { ReactNode, useEffect, useRef, useState } from "react";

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
  // Phones swipe, with the edge of the next format in view.
  display: { base: "none", md: "block" },
  position: "absolute",
  top: "50%",
  transform: "translateY(-50%)",
  width: "3rem",
  height: "3rem",
  backgroundColor: "midGray",
  border: "1px solid token(colors.lightGray)",
  fontSize: "1.5rem",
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
  const last = images.length - 1;

  const goTo = (next: number) => {
    onIndexChange(next);
    const element = scroller.current;
    if (!element) return;
    const distance = element.scrollWidth - element.clientWidth;
    element.scrollTo?.({ left: (next / last) * distance });
  };

  return (
    <div
      role="group"
      aria-label="Image format"
      className={css({ minWidth: 0 })}
    >
      <div className={css({ position: "relative" })}>
        <div
          ref={scroller}
          tabIndex={-1}
          onScroll={({ currentTarget }) => {
            const distance =
              currentTarget.scrollWidth - currentTarget.clientWidth;
            if (distance > 0) {
              onIndexChange(
                Math.round((currentTarget.scrollLeft / distance) * last),
              );
            }
          }}
          className={css({
            display: "flex",
            gap: "0.75rem",
            // Room to centre the first and last format.
            paddingInline: { base: "9%", md: 0 },
            marginInline: { base: "-1rem", md: 0 },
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
                height: {
                  base: "min(66dvh, 146vw)",
                  md: "calc(100dvh - 8.5rem)",
                },
                minHeight: "20rem",
                scrollSnapAlign: "center",
                scrollSnapStop: "always",
              })}
            >
              <img
                src={image.url}
                alt={`${SHARE_FORMATS[formats[position]].label} image: ${title}`}
                className={css({
                  maxWidth: { base: "100%", md: "calc(100% - 8rem)" },
                  maxHeight: "100%",
                  minHeight: 0,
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
          disabled={index === last}
          onClick={() => goTo(index + 1)}
        >
          ›
        </button>
      </div>
      <div
        className={css({
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: "0.4rem",
          marginTop: "0.6rem",
        })}
      >
        {formats.map((format, position) => (
          <span
            key={format}
            aria-hidden="true"
            data-current={position === index}
            className={css({
              width: "0.5rem",
              height: "0.5rem",
              borderRadius: "50%",
              backgroundColor: "lightGray",
              "&[data-current=true]": { backgroundColor: "gold" },
            })}
          />
        ))}
        <span aria-live="polite" className={css({ marginLeft: "0.4rem" })}>
          {SHARE_FORMATS[formats[index]].label}
        </span>
      </div>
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
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "0.5rem",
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
  /** Shown above the controls. */
  children?: ReactNode;
};

const download = css({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "0.6rem",
  padding: "0.75rem",
  border: "1px solid token(colors.gold)",
  color: "gold",
  fontWeight: "bold",
  _hover: { backgroundColor: "gold", color: "black" },
});

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className={css({ marginBottom: "0.5rem", fontWeight: "bold" })}>
        {title}
      </h3>
      {children}
    </section>
  );
}

export function SharePanel({ id, data, children }: Props) {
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

  if (images === null) {
    return (
      <div className={stack}>
        {children}
        <p role="alert">Your browser couldn&apos;t create the images.</p>
        <ShareLink id={id} />
      </div>
    );
  }
  if (!images) return <p className={hint}>Drawing the images…</p>;

  const image = images[index];
  return (
    <div
      className={css({
        display: "grid",
        gridTemplateColumns: {
          base: "minmax(0, 1fr)",
          md: "minmax(0, 1fr) 22rem",
        },
        gap: { base: "1.25rem", md: "2.5rem" },
        maxWidth: "75rem",
        margin: "0 auto",
      })}
    >
      <FormatGallery
        images={images}
        title={data.title}
        index={index}
        onIndexChange={setIndex}
      />
      <div
        className={css({
          display: "flex",
          flexDirection: "column",
          gap: "1.5rem",
          alignSelf: "center",
        })}
      >
        {children}
        <Section title="Style">
          <StylePicker value={style} onChange={setStyle} />
        </Section>
        <Section title="Share to">
          <ShareTargets
            url={`${window.location.origin}/s/${id}`}
            title={data.title}
            image={image}
          />
        </Section>
        <Section title="Public link">
          <ShareLink id={id} />
        </Section>
        <a className={download} href={image.url} download={image.file.name}>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className={css({ width: "1.25rem", height: "1.25rem" })}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M12 3v13m-6-6 6 6 6-6M4 21h16" />
          </svg>
          Download {SHARE_FORMATS[formats[index]].label.toLowerCase()} image
        </a>
      </div>
    </div>
  );
}
