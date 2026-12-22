"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconBell } from "@tabler/icons-react";
import { supabase } from "@/app/lib/supabaseClient";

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
    // la RLS fa arrivare solo le notifiche dell'utente collegato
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
      className="fixed right-4 top-4 z-50 flex h-12 w-12 items-center justify-center !rounded-full border border-slate-200 bg-white text-slate-700 shadow-lg"
    >
      <IconBell size={22} />
      {unread > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-bold text-white">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}
