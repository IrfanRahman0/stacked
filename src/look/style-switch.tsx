"use client";

import { useSyncExternalStore } from "react";
import { styles } from "./styles";

const page = () => document.documentElement;
function onStyleChange(changed: () => void) {
  const observer = new MutationObserver(changed);
  observer.observe(page(), { attributeFilter: ["data-style"] });
  return () => observer.disconnect();
}

export function StyleSwitch() {
  const current = useSyncExternalStore(
    onStyleChange,
    () => page().dataset.style,
    () => "black",
  );

  function choose(id: string) {
    page().dataset.style = id;
    try {
      localStorage.setItem("style", id);
    } catch {
      // The browser blocks storage: the style still changes for this visit.
    }
  }

  return (
    <div className="styles" role="group" aria-label="Style">
      {styles.map(({ id, name, colors: [left, right] }) => (
        <button
          key={id}
          type="button"
          aria-label={name}
          title={name}
          aria-pressed={id === current}
          onClick={() => choose(id)}
        >
          <i
            style={{
              background: `linear-gradient(135deg, ${left} 50%, ${right} 50%)`,
            }}
          />
        </button>
      ))}
    </div>
  );
}
