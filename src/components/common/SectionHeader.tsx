import { ReactNode } from "react";

import { css } from "../../../styled-system/css";

export function SectionHeader({
  children,
  detail,
}: {
  children: ReactNode;
  detail?: ReactNode;
}) {
  return (
    <div className={css({ marginBottom: "0.75rem", minHeight: "2.6rem" })}>
      <h2
        className={css({
          fontSize: "1.25rem",
          fontWeight: "bold",
          lineHeight: 1.2,
        })}
      >
        {children}
      </h2>
      {detail && (
        <p className={css({ color: "thinGray", fontSize: "0.9rem" })}>
          {detail}
        </p>
      )}
    </div>
  );
}
