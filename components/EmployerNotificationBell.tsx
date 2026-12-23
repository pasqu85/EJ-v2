"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { IconBell } from "@tabler/icons-react";
import { supabase } from "@/app/lib/supabaseClient";

const BELL_GLASS = {
  background:
    "linear-gradient(135deg, rgba(255, 255, 255, 0.55) 0%, rgba(255, 255, 255, 0.22) 100%)",
  border: "1px solid rgba(255, 255, 255, 0.75)",
  boxShadow:
    "0 12px 30px -8px rgba(15, 23, 42, 0.16), inset 0 1px 1px rgba(255, 255, 255, 0.9)",
  backdropFilter: "blur(24px) saturate(180%)",
  WebkitBackdropFilter: "blur(24px) saturate(180%)",
} as const;

export default function EmployerNotificationBell() {
  const pathname = usePathname();
  const [unread, setUnread] = useState(0);

  const refresh = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { count, error } = await supabase
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("read", false);
    if (!error) setUnread(count ?? 0);
  }, []);

  useEffect(() => {
    refresh();
    const channel = supabase
      .channel("employer-bell")
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, refresh)
      .subscribe();
    window.addEventListener("notifications-updated", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener("notifications-updated", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [refresh, pathname]);

  return (
    <Link
      href="/employer/notifications"
      aria-label={unread ? `Notifiche, ${unread} non lette` : "Notifiche"}
      style={BELL_GLASS}
      className="fixed right-4 top-4 z-50 flex h-12 w-12 items-center justify-center !rounded-full text-slate-800 transition-transform active:scale-90"
    >
      <IconBell size={22} stroke={2.2} />
      <AnimatePresence>
        {unread > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[11px] font-black text-white shadow-md shadow-rose-500/40 ring-2 ring-white"
          >
            {unread > 99 ? "99+" : unread}
          </motion.span>
        )}
      </AnimatePresence>
    </Link>
  );
}