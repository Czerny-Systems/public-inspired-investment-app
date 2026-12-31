// Purpose: useState persisted to localStorage, JSON encoded.
import { useEffect, useState } from "react";
import { loadJson, saveJson } from "../services/storage";
export function useLocalStorage<T>(key: string, initial: T): [T, (value: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => loadJson(key, initial));
  useEffect(() => { saveJson(key, value); }, [key, value]);
  return [value, setValue as (value: T | ((prev: T) => T)) => void];
}
