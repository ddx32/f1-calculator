import { SharedSavePage } from "./features/share/SharedSavePage";
import Main from "./Main";

export default function App() {
  const sharedId = /^\/s\/([^/]+)\/?$/.exec(window.location.pathname)?.[1];
  return sharedId ? <SharedSavePage id={sharedId} /> : <Main />;
}
