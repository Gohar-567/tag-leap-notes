"use client";

import { useEffect } from "react";

// Ports the reference page's wire() + keyboard handling. The grid, scrim, modal
// and reopen button are server-rendered; this attaches the same open/close
// behaviour to them and keeps <html dir/lang> in sync with the active language.
export default function ModalWiring({
  lang,
  dir,
}: {
  lang: string;
  dir: string;
}) {
  useEffect(() => {
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
  }, [lang, dir]);

  useEffect(() => {
    const scrim = document.getElementById("scrim") as HTMLElement | null;
    const reopen = document.getElementById("reopen") as HTMLElement | null;
    const closeBtn = document.getElementById("close");
    const chip = document.getElementById("mychip");
    if (!scrim || !reopen) return;

    const open = (on: boolean) => {
      scrim.hidden = !on;
      reopen.hidden = on;
      (on ? document.getElementById("close") : reopen)?.focus();
    };

    const onClose = () => open(false);
    const onScrim = (e: MouseEvent) => {
      if (e.target === scrim) open(false);
    };
    const onReopen = () => open(true);
    const onChipClick = () => open(true);
    const onChipKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open(true);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !scrim.hidden) {
        document.getElementById("close")?.click();
      }
    };

    closeBtn?.addEventListener("click", onClose);
    scrim.addEventListener("click", onScrim);
    reopen.addEventListener("click", onReopen);
    chip?.addEventListener("click", onChipClick);
    chip?.addEventListener("keydown", onChipKey);
    document.addEventListener("keydown", onEsc);

    return () => {
      closeBtn?.removeEventListener("click", onClose);
      scrim.removeEventListener("click", onScrim);
      reopen.removeEventListener("click", onReopen);
      chip?.removeEventListener("click", onChipClick);
      chip?.removeEventListener("keydown", onChipKey);
      document.removeEventListener("keydown", onEsc);
    };
  }, [lang]);

  return null;
}
