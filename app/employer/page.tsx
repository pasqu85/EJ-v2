"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/app/lib/supabaseClient";
import AddJobStepper from "@/components/AddJobStepper";
import ChristmasPromoBanner, { Promo } from "@/components/ChristmasPromoBanner";
import { Modal, ActionIcon, Text, Badge } from "@mantine/core";
import {
  IconPlus,
  IconMapPin,
  IconCalendarEvent,
  IconClock,
  IconTrash,
} from "@tabler/icons-react";
import { motion } from "framer-motion";

// --- TIPI ---
interface Business {
  id: string;
  name: string;
  address: string;
  type?: string | null;
  is_default?: boolean;
}

type JobRow = {
  id: string;
  employer_id: string;
  role: string;
  location: string;
  pay: string;
  start_date: string;
  end_date: string;
  business_id: string | null;
  business_name: string | null;
  business_type: string | null;
  business_address: string | null;
  created_at: string;
};

type JobUI = {
  id: string;
  role: string;
  location: string;
  pay: string;
  startDate: Date;
  endDate: Date;
  businessName?: string;
};

function toJobUI(r: JobRow): JobUI {
  return {
    id: r.id,
    role: r.role,
    location: r.location,
    pay: r.pay,
    startDate: new Date(r.start_date),
    endDate: new Date(r.end_date),
    businessName: r.business_name ?? undefined,
  };
}

// --------------------
// EMPLOYER PANEL
// --------------------
function EmployerPanel({
  businesses,
  jobs,
  onDeleteJob,
  deletingId,
  activePromo,
}: {
  businesses: Business[];
  jobs: JobUI[];
  onDeleteJob: (job: JobUI, e: React.MouseEvent) => void;
  deletingId: string | null;
  activePromo: Promo | null;
}) {
  const [opened, setOpened] = useState(false);

  const handleCreateJob = async (jobData: any) => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        alert("Sessione scaduta. Accedi nuovamente.");
        return;
      }

      const res = await fetch("/api/create-checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          jobData,
          promoCode: jobData.promoCode || "",
        }),
      });

      const json = await res.json();

      if (!res.ok) {
        alert(json.error || "Errore durante la pubblicazione.");
        return;
      }

      // PUBBLICAZIONE GRATUITA
      if (json.free) {
        alert(
          `Complimenti! Il tuo annuncio è stato pubblicato GRATIS${
            jobData.promoCode ? ` con ${String(jobData.promoCode).toUpperCase()}` : ""
          }! 🎄`
        );

        setOpened(false);
        window.location.reload();
        return;
      }

      // PAGAMENTO STRIPE
      if (json.url) {
        window.location.href = json.url;
        return;
      }

      alert("Non è stato possibile completare la pubblicazione.");
    } catch (error) {
      console.error("Errore pubblicazione:", error);
      alert("Si è verificato un errore. Riprova.");
    }
  };

  useEffect(() => {
    const handleOpen = () => setOpened(true);

    window.addEventListener("open-job-stepper", handleOpen);

    return () => window.removeEventListener("open-job-stepper", handleOpen);
  }, []);

  return (
    <div className="relative min-h-screen bg-slate-50/50 px-4 pt-6 pb-28 sm:p-6 overflow-x-clip">
      {/* SFONDI DECORATIVI */}
      <div className="absolute top-[-5%] right-[-5%] w-72 h-72 bg-blue-100/40 rounded-full blur-[100px] -z-10" />
      <div className="absolute bottom-[10%] left-[-5%] w-64 h-64 bg-emerald-100/40 rounded-full blur-[100px] -z-10" />

      <div className="max-w-2xl mx-auto z-10">
        {/* HEADER */}
        <header className="flex flex-wrap items-start justify-between gap-3 mb-8 pr-12 sm:pr-0">
          <div className="min-w-0">
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight leading-none">
              Dashboard
            </h2>
            <p className="text-slate-500 font-bold text-sm sm:text-base mt-1.5">
              Gestisci i tuoi annunci attivi
            </p>
          </div>

          <Badge
            size="lg"
            radius="md"
            variant="light"
            color="blue"
            className="h-8 shrink-0 whitespace-nowrap"
          >
            {jobs.length} Annunci
          </Badge>
        </header>

        {/* BANNER PROMO DINAMICO (letto da Supabase `promos`) */}
        {activePromo && (
          <div className="mb-8">
            <ChristmasPromoBanner promo={activePromo} />
          </div>
        )}

        {/* LISTA ANNUNCI */}
        <div className="space-y-5">
          {jobs.length > 0 ? (
            jobs.map((job, index) => (
              <motion.div
                key={job.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="group relative bg-white/80 backdrop-blur-sm p-5 sm:p-6 !rounded-[28px] sm:!rounded-[32px] border-2 border-white shadow-xl shadow-slate-200/50 hover:border-blue-500/20 transition-all cursor-pointer"
              >
                <div className="flex justify-between items-start gap-3 mb-4">
                  <div className="space-y-1 min-w-0">
                    <Text className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight leading-tight">
                      {job.role}
                    </Text>

                    <div className="flex items-center gap-1.5 text-slate-400 font-bold text-sm">
                      <IconMapPin
                        size={16}
                        stroke={2.5}
                        className="text-blue-500 shrink-0"
                      />
                      <span className="truncate">
                        {job.businessName || job.location}
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-2xl font-black text-blue-500 tracking-tighter leading-none">
                      {job.pay}
                    </div>

                    <Badge
                      color="emerald"
                      variant="light"
                      size="sm"
                      className="font-bold whitespace-nowrap mt-1.5"
                      leftSection={
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                      }
                    >
                      Attivo
                    </Badge>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <div className="flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0">
                      <IconCalendarEvent
                        size={15}
                        className="text-slate-500 shrink-0"
                      />

                      <Text className="text-xs font-black text-slate-600 uppercase whitespace-nowrap">
                        {job.startDate.toLocaleDateString("it-IT", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </Text>
                    </div>

                    <div className="flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0">
                      <IconClock size={15} className="text-slate-500 shrink-0" />

                      <Text className="text-xs font-black text-slate-600 uppercase whitespace-nowrap">
                        {job.startDate.getHours()}:00 — {job.endDate.getHours()}:00
                      </Text>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 p-1 shrink-0">
                    <ActionIcon
                      variant="light"
                      radius="xl"
                      color="red"
                      loading={deletingId === job.id}
                      aria-label={`Elimina ${job.role}`}
                      onClick={(e) => onDeleteJob(job, e)}
                    >
                      <IconTrash size={18} />
                    </ActionIcon>
                  </div>
                </div>
              </motion.div>
            ))
          ) : (
            <div className="text-center py-20 bg-white/50 border-2 border-dashed border-slate-200 rounded-[40px]">
              <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                <IconPlus size={40} />
              </div>

              <Text className="text-slate-500 font-black text-xl">
                Nessun annuncio
              </Text>

              <Text className="text-slate-400 font-bold">
                Inizia cliccando il tasto +
              </Text>
            </div>
          )}
        </div>
      </div>

      {/* MODALE NUOVO ANNUNCIO */}
      <Modal
        opened={opened}
        onClose={() => setOpened(false)}
        title={
          <Text className="font-black text-2xl tracking-tighter">
            Nuovo Annuncio
          </Text>
        }
        size="lg"
        radius="2.5rem"
        padding="xl"
        overlayProps={{
          backgroundOpacity: 0.6,
          blur: 8,
        }}
      >
        <AddJobStepper businesses={businesses} onComplete={handleCreateJob} />
      </Modal>
    </div>
  );
}

// --------------------
// PAGE PRINCIPALE
// --------------------
export default function EmployerPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [jobs, setJobs] = useState<JobUI[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [activePromo, setActivePromo] = useState<Promo | null>(null);

  const handleDeleteJob = async (job: JobUI, e: React.MouseEvent) => {
    e.stopPropagation();

    const confirmed = window.confirm(
      `Vuoi eliminare definitivamente l'annuncio "${job.role}"?`
    );
    if (!confirmed) return;

    setDeletingId(job.id);

    const { error } = await supabase.from("jobs").delete().eq("id", job.id);

    setDeletingId(null);

    if (error) {
      console.error("Errore eliminazione annuncio:", error);
      alert("Impossibile eliminare l'annuncio. Riprova.");
      return;
    }

    setJobs((prev) => prev.filter((j) => j.id !== job.id));
  };

  useEffect(() => {
    async function initEmployer() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/");
        return;
      }

      const { data: prof } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (prof?.role !== "employer") {
        router.replace("/");
        return;
      }

      const nowIso = new Date().toISOString();
      const { data: promoRow } = await supabase
        .from("promos")
        .select("*")
        .eq("active", true)
        .lte("starts_at", nowIso)
        .gt("ends_at", nowIso)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (promoRow) {
        if (promoRow.one_time_per_user) {
          const { data: used } = await supabase
            .from("promo_redemptions")
            .select("id")
            .eq("employer_id", user.id)
            .eq("promo_code", promoRow.code)
            .maybeSingle();

          setActivePromo(used ? null : (promoRow as Promo));
        } else {
          setActivePromo(promoRow as Promo);
        }
      } else {
        setActivePromo(null);
      }

      const { data: bList } = await supabase
        .from("businesses")
        .select("id, name, type, address, is_default")
        .eq("owner_id", user.id);

      setBusinesses((bList ?? []) as Business[]);

      const { data: jList } = await supabase
        .from("jobs")
        .select("*")
        .eq("employer_id", user.id)
        .order("created_at", { ascending: false });

      setJobs(((jList ?? []) as JobRow[]).map(toJobUI));

      setLoading(false);
    }

    initEmployer();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4" />

        <Text className="font-black text-slate-400 tracking-widest uppercase text-xs">
          Caricamento
        </Text>
      </div>
    );
  }

  return (
    <EmployerPanel
      businesses={businesses}
      jobs={jobs}
      onDeleteJob={handleDeleteJob}
      deletingId={deletingId}
      activePromo={activePromo}
    />
  );
}