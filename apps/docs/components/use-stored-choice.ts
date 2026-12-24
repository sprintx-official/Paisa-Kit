"use client";

import { useCallback, useEffect, useState } from "react";

const EVENT = "paisakit-choice";

export function useStoredChoice(key: string): [string | null, (value: string) => void] {
  const [value, setValue] = useState<string | null>(null);

  useEffect(() => {
    const read = () => setValue(window.localStorage.getItem(key));
    read();
    window.addEventListener(EVENT, read);
    return () => window.removeEventListener(EVENT, read);
  }, [key]);

  const store = useCallback(
    (next: string) => {
      window.localStorage.setItem(key, next);
      window.dispatchEvent(new Event(EVENT));
    },
    [key],
  );

  return [value, store];
}
