"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

// The language toggle stays client-side. Switching updates ?lang and lets the
// server component re-render in the other language — the same URL-driven switch
// the reference page did with history.replaceState.
export default function LangToggle({
  label,
  lang,
}: {
  label: string;
  lang: "en" | "ar";
}) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();

  const onClick = () => {
    const next = lang === "en" ? "ar" : "en";
    const params = new URLSearchParams(search.toString());
    params.set("lang", next);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  return (
    <button className="lang" id="lang" onClick={onClick}>
      {label}
    </button>
  );
}
