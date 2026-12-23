"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { FoodPicture, type PictureName, pictures } from "./food-picture";
import type { Day } from "./frame";

/** A cookie, so the server draws the right food straight away. */
function remember(name: PictureName) {
  document.cookie = `food=${name}; path=/; max-age=31536000; samesite=lax`;
}

/** Shows every picture filled with today's own food, to choose from. */
export function FoodPicker({
  current,
  ...day
}: Day & { current: PictureName }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  // Ten drawings are a lot of page, so they are only made when asked for.
  const [open, setOpen] = useState(false);
  const close = () => dialog.current?.close();
  // Next keeps the page when you leave it, so an open window would still be there.
  useLayoutEffect(() => {
    const window = dialog.current;
    return () => window?.close();
  }, []);

  return (
    <>
      <button
        type="button"
        className="button"
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        Change food
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="pick-food"
        onClose={() => setOpen(false)}
        onClick={(event) => event.target === event.currentTarget && close()}
      >
        <div className="pick">
          <h2 id="pick-food">Pick your food</h2>
          <p>{pictures[current].explain} as you eat.</p>
          <div className="looks">
            {open &&
              (Object.keys(pictures) as PictureName[]).map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={name === current}
                  onClick={(event) => {
                    remember(name);
                    event.currentTarget.closest("dialog")?.close();
                    router.refresh();
                  }}
                >
                  <FoodPicture name={name} {...day} />
                  {pictures[name].label}
                </button>
              ))}
          </div>
          <button type="button" className="button" onClick={close}>
            Close
          </button>
        </div>
      </dialog>
    </>
  );
}
