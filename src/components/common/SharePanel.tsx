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

/** Draws straight to a canvas: much faster than making a PNG of every style. */
function Slide({
  format,
  style,
  data,
}: {
  format: ShareFormat;
  style: ShareStyle;
  data: ShareImageData;
}) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isCurrent = true;
    drawShareImage(format, style, data).then(
      (canvas) => {
        if (!isCurrent) return;
        canvas.setAttribute("role", "img");
        canvas.setAttribute(
          "aria-label",
          `${SHARE_STYLES[style].label} ${SHARE_FORMATS[format].label.toLowerCase()} image: ${data.title}`,
        );
        container.current?.replaceChildren(canvas);
      },
      // The panel makes the same image and shows the error.
      () => {},
    );
    return () => {
      isCurrent = false;
    };
  }, [format, style, data]);

  return (
    <div
      ref={container}
      className={css({
        display: "grid",
        placeItems: "center",
        width: "100%",
        height: "100%",
        minHeight: 0,
        "& canvas": {
          maxWidth: { base: "100%", md: "calc(100% - 8rem)" },
          maxHeight: "100%",
          minHeight: 0,
        },
      })}
    />
  );
}

/** Swipe, scroll or use the arrows to choose a style. */
function StyleGallery({
  format,
  data,
  index,
  onIndexChange,
}: {
  format: ShareFormat;
  data: ShareImageData;
  index: number;
  onIndexChange: (index: number) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const last = styles.length - 1;

  const goTo = (next: number) => {
    onIndexChange(next);
    const element = scroller.current;
    if (!element) return;
    const distance = element.scrollWidth - element.clientWidth;
    element.scrollTo?.({ left: (next / last) * distance });
  };

  return (
    <div role="group" aria-label="Image style" className={css({ minWidth: 0 })}>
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
            // Room to centre the first and last style.
            paddingInline: { base: "9%", md: 0 },
            marginInline: { base: "-1rem", md: 0 },
            overflowX: "auto",
            scrollSnapType: "x mandatory",
            scrollBehavior: "smooth",
            scrollbarWidth: "none",
            _motionReduce: { scrollBehavior: "auto" },
          })}
        >
          {styles.map((style, position) => (
            <div
              key={style}
              className={css({
                flex: "0 0 100%",
                height: {
                  base: "min(66dvh, 146vw)",
                  md: "calc(100dvh - 8.5rem)",
                },
                minHeight: "20rem",
                scrollSnapAlign: "center",
                scrollSnapStop: "always",
              })}
            >
              {/* Only what's in view or a swipe away, to save memory. */}
              {Math.abs(position - index) <= 1 && (
                <Slide format={format} style={style} data={data} />
              )}
            </div>
          ))}
        </div>
        <button
          type="button"
          aria-label="Previous style"
          className={arrow}
          style={{ left: 0 }}
          disabled={index === 0}
          onClick={() => goTo(index - 1)}
        >
          ‹
        </button>
        <button
          type="button"
          aria-label="Next style"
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
        {styles.map((style, position) => (
          <span
            key={style}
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
          {SHARE_STYLES[styles[index]].label}
        </span>
      </div>
    </div>
  );
}

function FormatPicker({
  value,
  onChange,
}: {
  value: ShareFormat;
  onChange: (format: ShareFormat) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Image format"
      className={css({
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "0.5rem",
      })}
    >
      {formats.map((format) => {
        const { label, width, height } = SHARE_FORMATS[format];
        return (
          <button
            key={format}
            type="button"
            aria-pressed={format === value}
            onClick={() => onChange(format)}
            className={css({
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.6rem",
              padding: "0.6rem",
              backgroundColor: "transparent",
              border: "1px solid token(colors.lightGray)",
              _hover: { borderColor: "thinGray" },
              "&[aria-pressed=true]": {
                borderColor: "gold",
                backgroundColor: "midGray",
              },
            })}
          >
            <span
              aria-hidden="true"
              className={css({ height: "1.4rem", border: "2px solid" })}
              style={{ aspectRatio: width / height }}
            />
            {label}
          </button>
        );
      })}
    </div>
  );
}

type Props = {
  /** Undefined until the simulation is saved. */
  id?: string;
  /** Keep the same object between renders: a new one redraws the images. */
  data: ShareImageData;
  /** Takes the place of the sharing options until there's an id. */
  renderSaveForm?: (style: ShareStyle) => ReactNode;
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

export function SharePanel({ id, data, renderSaveForm }: Props) {
  const [format, setFormat] = useState<ShareFormat>("story");
  const [index, setIndex] = useState(0);
  const style = styles[index];
  /** The data after a pause in typing the title. */
  const [settledData, setSettledData] = useState(data);
  /** undefined: not made yet; null: failed. */
  const [image, setImage] = useState<Image | null>();

  useEffect(() => {
    const timer = setTimeout(() => setSettledData(data), 150);
    return () => clearTimeout(timer);
  }, [data]);

  useEffect(() => {
    let isCurrent = true;
    createImage(format, style, settledData).then(
      (result) => {
        if (isCurrent) setImage(result);
        else URL.revokeObjectURL(result.url);
      },
      () => isCurrent && setImage(null),
    );
    return () => {
      isCurrent = false;
    };
  }, [format, style, settledData]);

  // The old image stays usable until a new one replaces it.
  useEffect(
    () => () => {
      if (image) URL.revokeObjectURL(image.url);
    },
    [image],
  );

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
      {image === null ? (
        <p role="alert">Your browser couldn&apos;t create the images.</p>
      ) : (
        <StyleGallery
          format={format}
          data={settledData}
          index={index}
          onIndexChange={setIndex}
        />
      )}
      <div
        className={css({
          display: "flex",
          flexDirection: "column",
          gap: "1.5rem",
          alignSelf: "center",
        })}
      >
        <Section title="Format">
          <FormatPicker value={format} onChange={setFormat} />
        </Section>
        {id === undefined ? (
          renderSaveForm?.(style)
        ) : (
          <>
            {renderSaveForm && (
              <p role="status">
                Saved. Later changes to your simulation don&apos;t affect it,
                and you can delete it from your account.
              </p>
            )}
            {image && (
              <Section title="Share to">
                <ShareTargets
                  url={`${window.location.origin}/s/${id}`}
                  title={data.title}
                  image={image}
                />
              </Section>
            )}
            <Section title="Public link">
              <ShareLink id={id} />
            </Section>
          </>
        )}
        {image && (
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
            Download {SHARE_FORMATS[format].label.toLowerCase()} image
          </a>
        )}
      </div>
    </div>
  );
}
