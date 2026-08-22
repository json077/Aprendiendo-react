import { useEffect, useState } from "react";
import { Platform } from "react-native";

export function useClientReady() {
  const [ready, setReady] = useState(Platform.OS !== "web");

  useEffect(() => {
    setReady(true);
  }, []);

  return ready;
}
