"use client";
import { useEffect, useState, useSyncExternalStore } from "react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

const cls = "whitespace-nowrap text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-indigo-600";

type Env = "server" | "standalone" | "ios" | "other";

/** Lu une seule fois côté navigateur ; "server" pendant le rendu serveur (rien n'est affiché). */
function detectEnv(): Env {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return "standalone";
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return ios ? "ios" : "other";
}
const noSubscribe = () => () => {};

/**
 * Android / ordinateur (Chrome, Edge) : déclenche la fenêtre d'installation.
 * iPhone / iPad (Safari) : pas d'API d'installation, on affiche la marche à suivre.
 * Rien n'est affiché si l'application est déjà installée.
 */
export default function InstallButton() {
  const env = useSyncExternalStore(noSubscribe, detectEnv, () => "server" as Env);
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => { e.preventDefault(); setEvent(e as InstallEvent); };
    const onInstalled = () => setEvent(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const mode = env === "ios" ? "ios" : env === "other" && event ? "prompt" : "none";
  if (mode === "none") return null;

  if (mode === "prompt") {
    return (
      <button type="button" className={cls}
        onClick={async () => {
          if (!event) return;
          await event.prompt();
          await event.userChoice;
          setEvent(null);
        }}>
        📲 Installer l&apos;application
      </button>
    );
  }

  return (
    <span className="relative">
      <button type="button" className={cls} onClick={() => setHelp((v) => !v)} aria-expanded={help}>📲 Installer l&apos;application</button>
      {help && (
        <span role="dialog" className="absolute left-0 top-full z-30 mt-2 block w-64 rounded-2xl bg-white p-4 text-left text-sm normal-case tracking-normal text-slate-700 shadow-xl ring-1 ring-slate-200">
          <span className="block font-black text-slate-900">Sur iPhone / iPad</span>
          <span className="mt-2 block">1. Dans Safari, touche <b>Partager</b> (le carré avec une flèche).</span>
          <span className="mt-1 block">2. Choisis <b>Sur l&apos;écran d&apos;accueil</b>.</span>
          <span className="mt-1 block">3. Touche <b>Ajouter</b>.</span>
          <button type="button" onClick={() => setHelp(false)} className="mt-3 block text-xs font-bold text-indigo-600">Fermer</button>
        </span>
      )}
    </span>
  );
}
