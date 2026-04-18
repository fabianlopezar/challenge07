import { useEffect, useState } from "react";
import { Network, type ConnectionStatus } from "@capacitor/network";

export function useNetworkStatus() {
  const [status, setStatus] = useState<ConnectionStatus>({
    connected: typeof navigator !== "undefined" ? navigator.onLine : true,
    connectionType: "unknown",
  });

  useEffect(() => {
    let handle: { remove: () => Promise<void> } | undefined;

    const sync = async () => {
      try {
        const s = await Network.getStatus();
        setStatus(s);
      } catch {
        setStatus({
          connected: navigator.onLine,
          connectionType: navigator.onLine ? "unknown" : "none",
        });
      }
    };

    void sync();

    const onBrowser = () => {
      setStatus((prev) => ({
        ...prev,
        connected: navigator.onLine,
        connectionType: navigator.onLine ? prev.connectionType : "none",
      }));
    };

    window.addEventListener("online", onBrowser);
    window.addEventListener("offline", onBrowser);

    (async () => {
      try {
        handle = await Network.addListener("networkStatusChange", (s) => {
          setStatus(s);
        });
      } catch {
        /* plugin unavailable */
      }
    })();

    return () => {
      window.removeEventListener("online", onBrowser);
      window.removeEventListener("offline", onBrowser);
      void handle?.remove();
    };
  }, []);

  return status;
}
