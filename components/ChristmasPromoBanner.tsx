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
};

const THEME_STYLES: Record<
  string,
  {
    bg: string;
    shadow: string;
    badgeBg: string;
    badgeText: string;
    codeText: string;
    buttonBg: string;
    buttonHover: string;
  }
> = {
  christmas: {
    bg: "bg-[#163d2d]",
    shadow: "shadow-emerald-950/15",
    badgeBg: "bg-[#1f563e]",
    badgeText: "text-[#22c55e]",
    codeText: "text-[#163d2d]",
    buttonBg: "bg-[#0f8a3e]",
    buttonHover: "hover:bg-[#0c7233]",
  },
  valentine: {
    bg: "bg-gradient-to-br from-[#881337] via-[#be123c] to-[#e11d48]",
    shadow: "shadow-rose-950/20",
    badgeBg: "bg-white/15",
    badgeText: "text-rose-100",
    codeText: "text-[#9f1239]",
    buttonBg: "bg-[#e11d48]",
    buttonHover: "hover:bg-[#be123c]",
  },
};

export default function ChristmasPromoBanner({ promo }: { promo: Promo }) {
  const [copied, setCopied] = useState(false);

  const style = THEME_STYLES[promo.theme || "christmas"] || THEME_STYLES.christmas;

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
      className={`w-full rounded-[28px] p-6 text-white shadow-xl ${style.bg} ${style.shadow}`}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        {promo.badge_text && (
          <span
            className={`rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider ${style.badgeBg} ${style.badgeText}`}
          >
            {promo.badge_text}
          </span>
        )}
        {promo.date_label && (
          <span className="text-xs font-bold uppercase tracking-wide text-white/90">
            {promo.date_label}
          </span>
        )}
      </div>

      <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
        {promo.title}
      </h2>

      <p className="mt-2 text-sm font-medium text-white/85">
        {promo.subtitle}
      </p>

      <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-white py-2.5 pl-5 pr-2.5 shadow-inner">
        <span
          className={`select-all text-xl sm:text-2xl font-extrabold tracking-wide ${style.codeText}`}
        >
          {promo.code}
        </span>

        <button
          type="button"
          onClick={handleCopy}
          className={`flex shrink-0 items-center gap-1.5 !rounded-full px-4 py-2 text-sm font-bold text-white transition-all active:scale-95 ${style.buttonBg} ${style.buttonHover}`}
        >
          {copied ? (
            <>
              <IconCheck size={16} stroke={2.5} />
              Copiato!
            </>
          ) : (
            <>
              <IconCopy size={16} stroke={2.2} />
              Copia
            </>
          )}
        </button>
      </div>

      {promo.footnote && (
        <p className="mt-3.5 text-xs font-medium text-white/85">
          {promo.footnote}
        </p>
      )}
    </motion.div>
  );
}