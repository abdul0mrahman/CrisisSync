import { useState, useEffect } from "react";
import { WifiOff, Wifi } from "lucide-react";

export function OfflineBanner() {
  const [offline, setOffline] = useState(!navigator.onLine);
  const [justBack, setJustBack] = useState(false);

  useEffect(() => {
    const onOff = () => setOffline(true);
    const onOn = () => { setOffline(false); setJustBack(true); setTimeout(() => setJustBack(false), 3000); };
    window.addEventListener("offline", onOff);
    window.addEventListener("online", onOn);
    return () => { window.removeEventListener("offline", onOff); window.removeEventListener("online", onOn); };
  }, []);

  if (!offline && !justBack) return null;

  return (
    <div className={`flex items-center justify-center gap-2 px-4 py-2 text-xs font-mono transition-all ${
      offline
        ? "bg-red-500/10 border-b border-red-500/30 text-red-400"
        : "bg-green-500/10 border-b border-green-500/30 text-green-400"
    }`}>
      {offline
        ? <><WifiOff className="w-3.5 h-3.5" /> Offline — all data saved locally · incidents queued for sync</>
        : <><Wifi className="w-3.5 h-3.5" /> Back online — syncing queued actions…</>
      }
    </div>
  );
}
