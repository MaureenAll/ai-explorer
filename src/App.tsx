import * as React from "react";
import PresenterScreen from "./presenter/PresenterScreen";
import ParticipantScreen from "./participant/ParticipantScreen";

function route(): "presenter" | "participant" {
  return window.location.hash.startsWith("#/join") ? "participant" : "presenter";
}

export default function App() {
  const [r, setR] = React.useState(route);
  React.useEffect(() => {
    const onHash = () => setR(route());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  return r === "participant" ? <ParticipantScreen /> : <PresenterScreen />;
}
