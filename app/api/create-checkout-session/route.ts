import Stripe from "stripe";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

const ADMIN_TEST_CODE = "TESTDEV2026";
const ADMIN_TEST_EMAILS = ["mobilebloggerblog@gmail.com"]; // <-- metti la tua email di login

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

const PROMO_CODE = "NATALE2026";
const PROMO_START = new Date("2026-12-23T00:00:00+01:00");
const PROMO_END = new Date("2027-01-01T00:00:00+01:00");

export async function POST(req: Request) {
  let employerId: string | null = null;
  let promoWasReserved = false;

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

    // CODICE DI TEST RISERVATO (illimitato, solo per la tua email)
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

    // PROMO NATALE
    if (normalizedCode) {
      if (normalizedCode !== PROMO_CODE) {
        return NextResponse.json(
          { error: "Codice promozionale non valido." },
          { status: 400 }
        );
      }

      const now = new Date();

      if (now < PROMO_START || now >= PROMO_END) {
        return NextResponse.json(
          { error: "La promozione NATALE2026 non è attiva." },
          { status: 400 }
        );
      }

      // Prenota il diritto di utilizzo.
      // Il vincolo UNIQUE nel database impedisce doppi utilizzi.
      const { error: redemptionError } = await supabase
        .from("promo_redemptions")
        .insert({
          employer_id: employerId,
          promo_code: PROMO_CODE,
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

      promoWasReserved = true;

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

      if (jobError) {
        await supabase
          .from("promo_redemptions")
          .delete()
          .eq("employer_id", employerId)
          .eq("promo_code", PROMO_CODE);

        promoWasReserved = false;
        throw jobError;
      }

      await supabase
        .from("promo_redemptions")
        .update({ job_id: job.id })
        .eq("employer_id", employerId)
        .eq("promo_code", PROMO_CODE);

      return NextResponse.json({
        free: true,
        message: "Annuncio pubblicato gratuitamente!",
      });
    }

    // PAGAMENTO NORMALE STRIPE
    const baseUrl = "https://www.extrajobs.app";

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "eur",
            product_data: {
              name: `Pubblicazione annuncio: ${jobData.role}`,
            },
            unit_amount: 100,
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
        userId: employerId,
      },
    });

    return NextResponse.json({ url: session.url });

  } catch (err) {
    console.error("CREATE JOB ERROR:", err);

    // Se qualcosa va storto dopo la prenotazione,
    // libera il codice per permettere un nuovo tentativo.
    if (promoWasReserved && employerId) {
      await supabase
        .from("promo_redemptions")
        .delete()
        .eq("employer_id", employerId)
        .eq("promo_code", PROMO_CODE);
    }

    return NextResponse.json(
      { error: "Errore durante la pubblicazione dell'annuncio." },
      { status: 500 }
    );
  }
}