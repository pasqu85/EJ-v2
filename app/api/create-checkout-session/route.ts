import Stripe from "stripe";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

const ADMIN_TEST_CODE = "TESTDEV2026";
const ADMIN_TEST_EMAILS = ["mobilebloggerblog@gmail.com"];

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

const BASE_PRICE_CENTS = 100; // 1,00 €

export async function POST(req: Request) {
  let employerId: string | null = null;
  let reservedPromoCode: string | null = null;

  try {
    const authorization = req.headers.get("authorization");
    const token = authorization?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return NextResponse.json(
        { error: "Autenticazione richiesta." },
        { status: 401 }
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: "Sessione non valida." },
        { status: 401 }
      );
    }

    employerId = user.id;

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", employerId)
      .single();

    if (profileError || profile?.role !== "employer") {
      return NextResponse.json(
        { error: "Non sei autorizzato a pubblicare annunci." },
        { status: 403 }
      );
    }

    const { jobData, promoCode } = await req.json();

    if (
      !jobData ||
      !jobData.role ||
      !jobData.location ||
      !jobData.pay ||
      !jobData.startDate ||
      !jobData.endDate
    ) {
      return NextResponse.json(
        { error: "Dati dell'annuncio incompleti." },
        { status: 400 }
      );
    }

    const normalizedCode = String(promoCode || "")
      .trim()
      .toUpperCase();

    // 1. CODICE DI TEST RISERVATO (illimitato, solo per la tua email)
    if (normalizedCode === ADMIN_TEST_CODE) {
      const userEmail = (user.email || "").toLowerCase();

      if (!ADMIN_TEST_EMAILS.map((e) => e.toLowerCase()).includes(userEmail)) {
        return NextResponse.json(
          { error: "Codice promozionale non valido." },
          { status: 400 }
        );
      }

      const { error: testJobError } = await supabase.from("jobs").insert({
        employer_id: employerId,
        role: jobData.role,
        location: jobData.location,
        pay: jobData.pay,
        start_date: jobData.startDate,
        end_date: jobData.endDate,
        business_name: jobData.businessName || null,
        employment_type: jobData.employment_type || "extra",
        is_bubble: Boolean(jobData.is_bubble),
        bubble_message: jobData.bubble_message || null,
        status: "published",
      });

      if (testJobError) throw testJobError;

      return NextResponse.json({
        free: true,
        message: "Annuncio di test pubblicato gratuitamente!",
      });
    }

    // 2. GESTIONE PROMO DINAMICHE DAL DATABASE (`promos`)
    let finalPriceCents = BASE_PRICE_CENTS;
    let appliedPromoCode = "";

    if (normalizedCode) {
      const nowIso = new Date().toISOString();

      const { data: promo, error: promoError } = await supabase
        .from("promos")
        .select("*")
        .eq("code", normalizedCode)
        .eq("active", true)
        .lte("starts_at", nowIso)
        .gt("ends_at", nowIso)
        .maybeSingle();

      if (promoError) throw promoError;

      if (!promo) {
        return NextResponse.json(
          { error: "Codice promozionale non valido o non attivo." },
          { status: 400 }
        );
      }

      // Se la promo è utilizzabile una sola volta per utente, verifica in promo_redemptions
      if (promo.one_time_per_user) {
        const { data: alreadyUsed } = await supabase
          .from("promo_redemptions")
          .select("id")
          .eq("employer_id", employerId)
          .eq("promo_code", promo.code)
          .maybeSingle();

        if (alreadyUsed) {
          return NextResponse.json(
            { error: "Hai già utilizzato questo codice promozionale." },
            { status: 409 }
          );
        }
      }

      const discount = Math.min(100, Math.max(0, promo.discount_percent ?? 100));
      finalPriceCents = Math.round(BASE_PRICE_CENTS * (1 - discount / 100));
      appliedPromoCode = promo.code;

      // CASO A: Sconto 100% -> Pubblicazione gratuita
      if (finalPriceCents === 0) {
        if (promo.one_time_per_user) {
          const { error: redemptionError } = await supabase
            .from("promo_redemptions")
            .insert({
              employer_id: employerId,
              promo_code: promo.code,
            });

          if (redemptionError) {
            if (redemptionError.code === "23505") {
              return NextResponse.json(
                { error: "Hai già utilizzato questo codice promozionale." },
                { status: 409 }
              );
            }
            throw redemptionError;
          }

          reservedPromoCode = promo.code;
        }

        const { data: job, error: jobError } = await supabase
          .from("jobs")
          .insert({
            employer_id: employerId,
            role: jobData.role,
            location: jobData.location,
            pay: jobData.pay,
            start_date: jobData.startDate,
            end_date: jobData.endDate,
            business_name: jobData.businessName || null,
            employment_type: jobData.employment_type || "extra",
            is_bubble: Boolean(jobData.is_bubble),
            bubble_message: jobData.bubble_message || null,
            status: "published",
          })
          .select("id")
          .single();

        if (jobError) throw jobError;

        if (reservedPromoCode) {
          await supabase
            .from("promo_redemptions")
            .update({ job_id: job.id })
            .eq("employer_id", employerId)
            .eq("promo_code", reservedPromoCode);
          reservedPromoCode = null;
        }

        return NextResponse.json({
          free: true,
          message: "Annuncio pubblicato gratuitamente!",
        });
      }
    }

    // 3. PAGAMENTO STRIPE (prezzo pieno 1,00 € oppure scontato, es. 0,50 € con VALENTINO2027)
    const baseUrl = "https://www.extrajobs.app";

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "eur",
            product_data: {
              name: appliedPromoCode
                ? `Pubblicazione annuncio: ${jobData.role} (Promo ${appliedPromoCode})`
                : `Pubblicazione annuncio: ${jobData.role}`,
            },
            unit_amount: finalPriceCents,
          },
          quantity: 1,
        },
      ],
      success_url: `${baseUrl}/employer/success`,
      cancel_url: `${baseUrl}/employer`,
      metadata: {
        role: String(jobData.role),
        location: String(jobData.location),
        pay: String(jobData.pay),
        startDate: String(jobData.startDate),
        endDate: String(jobData.endDate),
        businessName: String(jobData.businessName || ""),
        employment_type: String(jobData.employment_type || "extra"),
        is_bubble: String(Boolean(jobData.is_bubble)),
        bubble_message: String(jobData.bubble_message || ""),
        promoCode: appliedPromoCode,
        userId: employerId,
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("CREATE JOB ERROR:", err);

    if (reservedPromoCode && employerId) {
      await supabase
        .from("promo_redemptions")
        .delete()
        .eq("employer_id", employerId)
        .eq("promo_code", reservedPromoCode);
    }

    return NextResponse.json(
      { error: "Errore durante la pubblicazione dell'annuncio." },
      { status: 500 }
    );
  }
}