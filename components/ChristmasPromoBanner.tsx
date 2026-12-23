"use client";

import { useState } from "react";
import { IconCopy, IconCheck } from "@tabler/icons-react";
import { motion } from "framer-motion";

const PROMO_CODE = "NATALE2026";

export default function ChristmasPromoBanner() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(PROMO_CODE);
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
      className="w-full rounded-[28px] bg-[#163d2d] p-6 text-white shadow-xl shadow-emerald-950/15"
    >
      {/* Riga superiore: Badge + Date */}
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="rounded-full bg-[#1f563e] px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#22c55e]">
          PROMO NATALIZIA
        </span>
        <span className="text-xs font-bold uppercase tracking-wide text-white/90">
          24–31 DICEMBRE
        </span>
      </div>

      {/* Titolo */}
      <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
        Questo Natale, pubblica gratis! <span role="img" aria-label="albero di natale">🎄</span>
      </h2>

      {/* Sottotitolo */}
      <p className="mt-2 text-sm font-medium text-white/85">
        Trova il personale che ti serve senza spendere un euro. Usa il codice promozionale:
      </p>

      {/* Box codice promozionale + pulsante Copia */}
      <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-white py-2.5 pl-5 pr-2.5 shadow-inner">
        <span className="select-all text-xl sm:text-2xl font-extrabold tracking-wide text-[#163d2d]">
          {PROMO_CODE}
        </span>

        <button
          type="button"
          onClick={handleCopy}
          className="flex shrink-0 items-center gap-1.5 !rounded-full bg-[#0f8a3e] px-4 py-2 text-sm font-bold text-white transition-all hover:bg-[#0c7233] active:scale-95"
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

      {/* Nota finale */}
      <p className="mt-3.5 text-xs font-medium text-white/80">
        100% di sconto sulla pubblicazione dell'annuncio.
      </p>
    </motion.div>
  );
}
