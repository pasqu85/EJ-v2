"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  IconBell,
  IconCheck,
  IconChecks,
  IconChevronLeft,
  IconChevronRight,
  IconPhone,
  IconTrash,
  IconUserCheck,
  IconUserX,
  IconBrandWhatsapp,
} from "@tabler/icons-react";
import { supabase } from "@/app/lib/supabaseClient";

type NotificationMeta = {
  type?: string;
  application_id?: string;
  job_id?: string;
  worker_id?: string;
};

type NotificationRow = {
  id: string;
  title: string | null;
  body: string | null;
  message?: string | null;
  type?: string | null;
  meta?: NotificationMeta | null;
  created_at: string;
  read: boolean;
};

type WorkerProfile = {
  id: string;
  name: string | null;
  surname: string | null;
  phone: string | null;
  avatar_url?: string | null;
};

function timeAgo(iso: string) {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return "Ora";
  if (diff < 3600) return `${Math.floor(diff / 60)} min fa`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} ore fa`;
  if (diff < 172800) return "Ieri";
  return new Date(iso).toLocaleDateString("it-IT", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getInitials(name?: string | null, surname?: string | null) {
  return `${name?.[0] ?? ""}${surname?.[0] ?? ""}`.toUpperCase() || "U";
}

export default function EmployerNotificationsPage() {
  const router = useRouter();
  const [items, setItems] = useState<NotificationRow[] | null>(null);
  const [workers, setWorkers] = useState<Record<string, WorkerProfile>>({});
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

const { data, error } = await supabase
  .from("notifications")
  .select("id, title, body, type, meta, created_at, read")
  .eq("user_id", user.id)
  .order("created_at", { ascending: false })
  .limit(50);

    if (error) {
      // Fallback nel caso alcune colonne opzionali (message/meta) non esistano ancora sul DB
      const fallback = await supabase
        .from("notifications")
        .select("id, title, body, created_at, read")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50);

      if (fallback.error) {
        setFailed(true);
        return;
      }
      setFailed(false);
      setItems((fallback.data ?? []) as NotificationRow[]);
      return;
    }

    const rows = (data ?? []) as NotificationRow[];
    setFailed(false);
    setItems(rows);

    // Recupera i profili dei candidati se presenti in meta.worker_id
    const workerIds = Array.from(
      new Set(
        rows
          .map((r) => r.meta?.worker_id)
          .filter((id): id is string => Boolean(id))
      )
    );

    if (workerIds.length > 0) {
      const { data: profs } = await supabase
        .from("profiles")
        .select("id, name, surname, phone, avatar_url")
        .in("id", workerIds);

      if (profs) {
        const map: Record<string, WorkerProfile> = {};
        profs.forEach((p: any) => {
          map[p.id] = p as WorkerProfile;
        });
        setWorkers(map);
      }
    }
  }, []);

  useEffect(() => {
    load();
    const channel = supabase
      .channel("employer-notifications-page")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications" },
        load
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [load]);

  const unreadCount = useMemo(
    () => (items ?? []).filter((n) => !n.read).length,
    [items]
  );

  const visibleItems = useMemo(() => {
    if (!items) return null;
    return filter === "unread" ? items.filter((n) => !n.read) : items;
  }, [items, filter]);

  const markAsRead = async (id: string) => {
    setItems((prev) =>
      prev ? prev.map((n) => (n.id === id ? { ...n, read: true } : n)) : prev
    );
    await supabase.from("notifications").update({ read: true }).eq("id", id);
    window.dispatchEvent(new Event("notifications-updated"));
  };

  const markAllAsRead = async () => {
    const ids = (items ?? []).filter((n) => !n.read).map((n) => n.id);
    if (!ids.length) return;
    setItems((prev) => (prev ? prev.map((n) => ({ ...n, read: true })) : prev));
    await supabase.from("notifications").update({ read: true }).in("id", ids);
    window.dispatchEvent(new Event("notifications-updated"));
  };

  const deleteNotification = async (id: string) => {
    setItems((prev) => (prev ? prev.filter((n) => n.id !== id) : prev));
    await supabase.from("notifications").delete().eq("id", id);
    window.dispatchEvent(new Event("notifications-updated"));
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-50 px-4 pb-36 pt-6">
      {/* Sfondi sfumati per dare profondità al Liquid Glass */}
      <div className="pointer-events-none fixed -top-20 -right-20 h-72 w-72 rounded-full bg-blue-200/45 blur-[100px]" />
      <div className="pointer-events-none fixed bottom-20 -left-20 h-72 w-72 rounded-full bg-emerald-200/35 blur-[100px]" />

      <div className="relative z-10 mx-auto max-w-xl">
        {/* HEADER */}
        <div className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.back()}
              className="flex h-10 w-10 items-center justify-center !rounded-full border border-white/80 bg-white/70 text-slate-600 shadow-sm backdrop-blur-xl transition active:scale-90"
              aria-label="Indietro"
            >
              <IconChevronLeft size={20} stroke={2.4} />
            </button>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-slate-900">
                Notifiche
              </h1>
              <p className="text-xs font-bold text-slate-400">
                {unreadCount > 0
                  ? `${unreadCount} da leggere`
                  : "Tutto aggiornato"}
              </p>
            </div>
          </div>

          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="flex items-center gap-1.5 !rounded-full border border-blue-200/70 bg-white/80 px-3.5 py-2 text-xs font-extrabold text-blue-700 shadow-sm backdrop-blur-xl transition hover:bg-blue-50 active:scale-95"
            >
              <IconChecks size={15} />
              Segna lette
            </button>
          )}
        </div>

        {/* FILTRI PILLOLA */}
        <div className="mb-5 flex w-fit items-center gap-1 !rounded-full border border-white/80 bg-white/60 p-1 shadow-sm backdrop-blur-xl">
          {(["all", "unread"] as const).map((tab) => {
            const active = filter === tab;
            return (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`relative px-4 py-1.5 text-xs font-extrabold transition-colors !rounded-full ${active ? "text-blue-950" : "text-slate-500 hover:text-slate-800"
                  }`}
              >
                {active && (
                  <motion.div
                    layoutId="notifFilterPill"
                    className="absolute inset-0 !rounded-full bg-white shadow-sm ring-1 ring-slate-200/60"
                    transition={{ type: "spring", stiffness: 450, damping: 32 }}
                  />
                )}
                <span className="relative z-10">
                  {tab === "all"
                    ? "Tutte"
                    : `Non lette${unreadCount ? ` (${unreadCount})` : ""}`}
                </span>
              </button>
            );
          })}
        </div>

        {/* STATI */}
        {failed && (
          <div className="rounded-3xl border border-red-200 bg-red-50/80 p-5 text-sm font-semibold text-red-700 backdrop-blur-xl">
            Non riesco a caricare le notifiche. Ricarica la pagina.
          </div>
        )}

        {!failed && visibleItems === null && (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-3xl border border-white bg-white/60 backdrop-blur-md"
              />
            ))}
          </div>
        )}

        {visibleItems?.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-[32px] border border-dashed border-slate-200 bg-white/60 p-12 text-center backdrop-blur-xl">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <IconBell size={28} />
            </div>
            <p className="text-base font-black text-slate-800">
              {filter === "unread"
                ? "Nessuna notifica non letta"
                : "Ancora nessuna notifica"}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-500">
              Qui vedrai chi si candida ai tuoi turni in tempo reale.
            </p>
          </div>
        )}

        {/* LISTA NOTIFICHE */}
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {visibleItems?.map((n) => {
              const workerId = n.meta?.worker_id;
              const worker = workerId ? workers[workerId] : undefined;
              const isWithdrawn =
                n.meta?.type === "withdrawn" ||
                n.title?.toLowerCase().includes("annullat");
              const text = n.body || n.message || "";
              const cleanPhone = worker?.phone?.replace(/\s+/g, "");

              return (
                <motion.div
                  key={n.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  className={`group relative overflow-hidden rounded-[26px] border p-4 transition-all backdrop-blur-2xl ${n.read
                    ? "border-white/80 bg-white/75 shadow-sm"
                    : "border-blue-200/90 bg-gradient-to-br from-white/95 via-blue-50/75 to-white/80 shadow-[0_14px_30px_-10px_rgba(37,99,235,0.2)]"
                    }`}
                >
                  {/* Pallino non letta */}
                  {!n.read && (
                    <span className="absolute right-4 top-4 h-2.5 w-2.5 rounded-full bg-blue-600 ring-4 ring-blue-100" />
                  )}

                  <div className="flex items-start gap-3.5">
                    {/* Avatar candidato o icona notifica */}
                    {worker?.avatar_url ? (
                      <img
                        src={worker.avatar_url}
                        alt={worker.name ?? "Candidato"}
                        className="h-12 w-12 shrink-0 rounded-2xl object-cover ring-2 ring-white shadow-sm"
                      />
                    ) : worker ? (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-sm font-black text-white shadow-sm">
                        {getInitials(worker.name, worker.surname)}
                      </div>
                    ) : (
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${isWithdrawn
                          ? "bg-amber-50 text-amber-600"
                          : "bg-blue-50 text-blue-600"
                          }`}
                      >
                        {isWithdrawn ? (
                          <IconUserX size={22} stroke={2.2} />
                        ) : (
                          <IconUserCheck size={22} stroke={2.2} />
                        )}
                      </div>
                    )}

                    {/* Contenuto */}
                    <div className="min-w-0 flex-1 pr-4">
                      <div className="flex items-center gap-2">
                        <h2 className="truncate text-base font-black text-slate-900">
                          {worker
                            ? `${worker.name ?? ""} ${worker.surname ?? ""}`.trim() ||
                            n.title ||
                            "Nuova candidatura"
                            : n.title || "Notifica"}
                        </h2>
                      </div>

                      {text && (
                        <p className="mt-0.5 text-sm font-medium leading-snug text-slate-600">
                          {text}
                        </p>
                      )}

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-bold text-slate-400">
                          {timeAgo(n.created_at)}
                        </span>

                        {!n.read && (
                          <button
                            onClick={() => markAsRead(n.id)}
                            className="flex items-center gap-1 rounded-full bg-blue-100/70 px-2.5 py-0.5 text-[10px] font-extrabold text-blue-700 transition hover:bg-blue-100"
                          >
                            <IconCheck size={12} />
                            Letta
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* AZIONI RAPIDE */}
                  <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100/80 pt-3">
                    <div className="flex items-center gap-2">
                      <Link
                        href={
                          n.meta?.job_id
                            ? `/employer/jobs?jobId=${n.meta.job_id}`
                            : "/employer/jobs"
                        }
                        onClick={() => !n.read && markAsRead(n.id)}
                        className="flex items-center gap-1 !rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white !no-underline transition hover:bg-slate-800 active:scale-95"
                      >
                        Vedi annuncio
                        <IconChevronRight size={14} />
                      </Link>

                      {cleanPhone && (
                        <>
                          <a
                            href={`tel:${cleanPhone}`}
                            className="flex h-8 w-8 items-center justify-center !rounded-full border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 active:scale-90"
                            aria-label="Chiama candidato"
                          >
                            <IconPhone size={15} />
                          </a>
                          <a
                            href={`https://wa.me/${cleanPhone.replace("+", "")}`}
                            target="_blank"
                            rel="noreferrer"
                            className="flex h-8 w-8 items-center justify-center !rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 transition hover:bg-emerald-100 active:scale-90"
                            aria-label="Scrivi su WhatsApp"
                          >
                            <IconBrandWhatsapp size={16} />
                          </a>
                        </>
                      )}
                    </div>

                    <button
                      onClick={() => deleteNotification(n.id)}
                      className="flex h-8 w-8 items-center justify-center !rounded-full text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 active:scale-90"
                      aria-label="Elimina notifica"
                    >
                      <IconTrash size={16} />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}