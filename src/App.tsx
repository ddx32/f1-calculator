import { useEffect } from "react";

import { SharedSavePage } from "./components/SharedSave/SharedSavePage";
import Main from "./Main";
import { useStore } from "./store";

export default function App() {
  const sharedId = /^\/s\/([^/]+)\/?$/.exec(window.location.pathname)?.[1];
  return sharedId ? <SharedSavePage id={sharedId} /> : <Calculator />;
}

function Calculator() {
  const fetchAll = useStore((s) => s.fetchAll);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return <Main />;
}
