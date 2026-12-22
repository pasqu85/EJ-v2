"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/app/lib/supabaseClient";

type Notification = {
  id: string;
  title: string | null;
  body: string | null;
  created_at: string;
  read: boolean;
};

export default function EmployerNotificationsPage() {
  const [items, setItems] = useState<Notification[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data, error } = await supabase
      .from("notifications")
      .select("id, title, body, created_at, read")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) return setFailed(true);
    setFailed(false);
    setItems(data as Notification[]);

    // segna come lette quelle mostrate
    const ids = data.filter((n) => !n.read).map((n) => n.id);
    if (ids.length) {
      await supabase.from("notifications").update({ read: true }).in("id", ids);
      window.dispatchEvent(new Event("notifications-updated"));
    }
  }, []);

  useEffect(() => {
    load();
    const channel = supabase
      .channel("employer-notifications-page")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications" }, load)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [load]);

  return (
    <div className="min-h-screen bg-slate-50 p-5 pb-32">
      <div className="mx-auto max-w-xl">
        <h1 className="mb-6 pr-16 text-3xl font-black">Notifiche</h1>

        {failed && <p className="text-red-600">Non riesco a caricare le notifiche. Ricarica la pagina.</p>}
        {!failed && items === null && <p className="text-slate-400">Caricamento…</p>}
        {items?.length === 0 && (
          <p className="text-slate-500">Ancora nessuna notifica. Qui vedrai le nuove candidature.</p>
        )}

        <div className="space-y-3">
          {items?.map((n) => (
            <Link
              key={n.id}
              href="/employer/jobs"
              className={`block rounded-3xl border p-5 !no-underline shadow-sm ${
                n.read ? "border-slate-200 bg-white" : "border-blue-300 bg-blue-50"
              }`}
            >
              <div className="text-lg font-black text-slate-900">{n.title}</div>
              <div className="mt-1 text-slate-600">{n.body}</div>
              <div className="mt-3 text-xs text-slate-400">
                {new Date(n.created_at).toLocaleString("it-IT")}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
