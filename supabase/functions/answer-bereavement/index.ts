import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { BEREAVEMENT_REFORM_DATE, bereavementDuration, latestBereavementStart } from "../bereavement-rules.js";
import { servePermit } from "../_shared/permit-quota.ts";

const allowedOrigins = new Set([
  "https://str-ig.github.io",
  "http://localhost:8000",
]);
const workShifts = new Set(["morning", "afternoon", "night-start", "night-previous", "rest"]);
const relationshipScopes = new Set(["eligible", "review"]);

function isAllowedOrigin(origin: string) {
  if (allowedOrigins.has(origin)) return true;
  try {
    const url = new URL(origin);
    return (url.hostname === "localhost" || url.hostname === "127.0.0.1") && url.protocol === "http:";
  } catch {
    return false;
  }
}

function corsHeaders(req: Request) {
  const origin = req.headers.get("Origin") ?? "";
  return {
    "Access-Control-Allow-Origin": isAllowedOrigin(origin) ? origin : "https://str-ig.github.io",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
    "Vary": "Origin",
  };
}

function json(req: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders(req) });
}

function cleanEmail(value: unknown) {
  return String(value ?? "").trim().toLowerCase();
}

function isIsoDate(value: unknown): value is string {
  const text = String(value ?? "");
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
  return date.getFullYear() === Number(match[1]) && date.getMonth() === Number(match[2]) - 1 && date.getDate() === Number(match[3]);
}

function isTime(value: unknown): value is string {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value ?? ""));
}

function secretKey() {
  const modernKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (modernKeys) {
    try {
      const parsed = JSON.parse(modernKeys);
      if (parsed?.default) return String(parsed.default);
    } catch {
      // Use the legacy key below when the modern key set is unavailable or malformed.
    }
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}


function extractOutputText(data: any) {
  if (typeof data?.output_text === "string") return data.output_text;
  for (const item of data?.output ?? []) {
    for (const content of item?.content ?? []) {
      if (content?.type === "output_text" && typeof content.text === "string") return content.text;
    }
  }
  return "";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" }).format(new Date(`${value}T12:00:00+02:00`));
}

servePermit(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "POST") return json(req, { error: "METHOD_NOT_ALLOWED" }, 405);

  try {
    const openAiKey = Deno.env.get("OPENAI_API_KEY") || "";
    if (!openAiKey) return new Response(JSON.stringify({error:"SERVER_CONFIGURATION"}), {status:500});
const body = await req.json().catch(() => ({}));
    const relationship = String(body?.relationship ?? "").trim().slice(0, 100);
    const relationshipScope = String(body?.relationshipScope ?? "");
    const deathDate = String(body?.deathDate ?? "");
    const deathTime = String(body?.deathTime ?? "");
    const workShift = String(body?.workShift ?? "");
    const travel = String(body?.travel ?? "");
    const leaveDays = Array.isArray(body?.leaveDays) ? body.leaveDays.map((value: unknown) => String(value)) : [];
    const duration = bereavementDuration(relationship, relationshipScope, deathDate, travel);
    const latestStart = latestBereavementStart(deathDate);

    const validCore = Boolean(relationship) && relationshipScopes.has(relationshipScope) && isIsoDate(deathDate) && isTime(deathTime) && workShifts.has(workShift) && (travel === "yes" || travel === "no");
    const validDays = leaveDays.length === (duration ?? 1) && leaveDays.every(isIsoDate) && new Set(leaveDays).size === leaveDays.length && leaveDays.every((day: string) => day >= deathDate) && leaveDays.every((day: string, index: number) => index === 0 || day > leaveDays[index - 1]);
    if (!validCore || !validDays || (latestStart && leaveDays[0] > latestStart)) return json(req, { error: "INVALID_QUESTIONNAIRE" }, 400);

    if (duration === null) return json(req, { guidance: {
      status: "review",
      title: "Consulta el parentesco con STR-IG",
      summary: "El vínculo indicado requiere revisión antes de asignar una duración al permiso.",
    } });

    const facts = { relationship, relationshipScope, deathDate, deathTime, workShift, travel, applicableDuration: duration, latestStart, leaveDays };
    const aiResponse = await fetch("https://api.openai.com/v1/responses", {signal: AbortSignal.timeout(25000),
      method: "POST",
      headers: { "Authorization": `Bearer ${openAiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gpt-5.4-mini",
        store: false,
        reasoning: { effort: "low" },
        max_output_tokens: 700,
        instructions: `Eres un asistente informativo de la sección sindical STR-IG. Analiza exclusivamente datos estructurados de un permiso por fallecimiento familiar. La referencia es el artículo 37.3.b bis del Estatuto de los Trabajadores. Para fallecimientos desde el ${BEREAVEMENT_REFORM_DATE}, hay 10 días laborables para cónyuge, pareja de hecho o primer grado de consanguinidad y 3 días para primer grado de afinidad o segundo grado de consanguinidad o afinidad, ampliables a 5 si se necesita desplazamiento. Se puede iniciar dentro de las cuatro semanas posteriores. Para fechas anteriores aplica el régimen anterior de 2 días o 4 si hay desplazamiento. Usa applicableDuration como duración calculada. No afirmes que existe disfrute discontinuo. La norma no fija una distancia mínima para este supuesto. No inventes pactos, horarios, documentos ni criterios empresariales. Los familiares consanguíneos de una pareja de hecho marcados como review no están incluidos expresamente en la cláusula de fallecimiento y requieren revisión de STR-IG. La hora, el turno y el calendario pueden afectar al inicio del cómputo. Da una orientación clara, prudente y breve, nunca una garantía jurídica. Responde en español y no incluyas datos personales.`,
        input: JSON.stringify(facts),
        text: { verbosity: "low", format: { type: "json_schema", name: "bereavement_guidance", strict: true, schema: {
          type: "object",
          properties: {
            status: { type: "string", enum: ["compatible", "review", "not_compatible"] },
            title: { type: "string" },
            summary: { type: "string" },
            reasons: { type: "array", items: { type: "string" } },
            recommendations: { type: "array", items: { type: "string" } }
          },
          required: ["status", "title", "summary", "reasons", "recommendations"], additionalProperties: false
        } } }
      }),
    });

    const aiData = await aiResponse.json().catch(() => ({}));
    if (!aiResponse.ok) {
      console.error("OpenAI bereavement guidance failed", aiResponse.status, aiData?.error?.code ?? "unknown");
      return json(req, { error: "AI_UNAVAILABLE" }, 502);
    }
    const outputText = extractOutputText(aiData);
    if (!outputText) return json(req, { error: "AI_EMPTY_RESPONSE" }, 502);
    const aiGuidance = JSON.parse(outputText);

    const documentation = [
      "Documento o justificante del fallecimiento.",
      "Documento que acredite el parentesco, matrimonio o pareja de hecho.",
    ];
    if (travel === "yes") documentation.push("Justificación del desplazamiento, si la empresa la solicita.");

    return json(req, { guidance: {
      ...aiGuidance,
      status: aiGuidance.status,
      duration: `${duration} días laborables`,
      anticipatedDays: leaveDays.map(formatDate),
      documentation,
      warning: "El cómputo puede variar según el momento del fallecimiento, el turno asignado y el calendario laboral. Confirma las fechas con STR-IG si existe cualquier duda.",
    } });
  } catch (error) {
    console.error("Unexpected answer-bereavement error", error instanceof Error ? error.message : "unknown");
    return json(req, { error: "UNEXPECTED_ERROR" }, 500);
  }
});
