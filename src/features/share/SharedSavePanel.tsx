import { useState } from "react";

import { getShareImageData } from "./shareImage";
import { SharePanel } from "./SharePanel";

type Props = {
  id: string;
  save: { title: string } & Parameters<typeof getShareImageData>[1];
};

export function SharedSavePanel({ id, save }: Props) {
  const [data] = useState(() => getShareImageData(save.title, save));
  return <SharePanel id={id} data={data} />;
}
