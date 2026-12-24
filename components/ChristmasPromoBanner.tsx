"use client";

import { useState } from "react";
import { IconCopy, IconCheck } from "@tabler/icons-react";
import { motion } from "framer-motion";

export type Promo = {
  id: string;
  code: string;
  badge_text: string | null;
  title: string;
  subtitle: string;
  date_label: string | null;
  footnote: string | null;
  starts_at: string;
  ends_at: string;
  one_time_per_user: boolean;
  discount_percent?: number;
  theme?: string;
  bg_css?: string | null;
  badge_bg_css?: string | null;
  badge_text_css?: string | null;
  code_text_css?: string | null;
  button_css?: string | null;
};

const FALLBACK_THEMES = {
  christmas: {
    bg: "#163d2d",
    badgeBg: "#1f563e",
    badgeText: "#22c55e",
    codeText: "#163d2d",
    buttonBg: "#0f8a3e",
  },
  valentine: {
    bg: "linear-gradient(135deg, #881337 0%, #be123c 55%, #e11d48 100%)",
    badgeBg: "rgba(255, 255, 255, 0.16)",
    badgeText: "#ffe4e6",
    codeText: "#9f1239",
    buttonBg: "#e11d48",
  },
};

export default function ChristmasPromoBanner({ promo }: { promo: Promo }) {
  const [copied, setCopied] = useState(false);

  const fallback =
    promo.theme === "valentine"
      ? FALLBACK_THEMES.valentine
      : FALLBACK_THEMES.christmas;

  const bgValue = promo.bg_css || fallback.bg;
  const badgeBgValue = promo.badge_bg_css || fallback.badgeBg;
  const badgeTextValue = promo.badge_text_css || fallback.badgeText;
  const codeTextValue = promo.code_text_css || fallback.codeText;
  const buttonBgValue = promo.button_css || fallback.buttonBg;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(promo.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Errore copia codice:", err);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 360, damping: 28 }}
      style={{ background: bgValue }}
      className="w-full rounded-[24px] sm:rounded-[28px] p-5 sm:p-6 text-white shadow-xl"
    >
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        {promo.badge_text && (
          <span
            style={{
              backgroundColor: badgeBgValue,
              color: badgeTextValue,
            }}
            className="rounded-full px-3 py-1 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider whitespace-nowrap"
          >
            {promo.badge_text}
          </span>
        )}
        {promo.date_label && (
          <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wide text-white/90 whitespace-nowrap">
            {promo.date_label}
          </span>
        )}
      </div>

      <h2 className="text-xl sm:text-3xl font-black tracking-tight text-white leading-tight">
        {promo.title}
      </h2>

      <p className="mt-2 text-xs sm:text-sm font-medium text-white/85 leading-relaxed">
        {promo.subtitle}
      </p>

      <div className="mt-4 flex items-center justify-between gap-2.5 rounded-2xl bg-white py-2 pl-4 pr-2 sm:py-2.5 sm:pl-5 sm:pr-2.5 shadow-inner">
        <span
          style={{ color: codeTextValue }}
          className="min-w-0 truncate select-all text-base sm:text-2xl font-extrabold tracking-wide"
        >
          {promo.code}
        </span>

        <button
          type="button"
          onClick={handleCopy}
          style={{ backgroundColor: buttonBgValue }}
          className="flex shrink-0 items-center gap-1.5 !rounded-full px-3.5 py-2 sm:px-4 text-xs sm:text-sm font-bold text-white transition-all hover:opacity-95 active:scale-95"
        >
          {copied ? (
            <>
              <IconCheck size={15} stroke={2.5} />
              Copiato!
            </>
          ) : (
            <>
              <IconCopy size={15} stroke={2.2} />
              Copia
            </>
          )}
        </button>
      </div>

      {promo.footnote && (
        <p className="mt-3.5 text-[11px] sm:text-xs font-medium text-white/85 leading-snug">
          {promo.footnote}
        </p>
      )}
    </motion.div>
  );
}