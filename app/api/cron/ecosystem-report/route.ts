import { timingSafeEqual } from "node:crypto";
import { neon } from "@neondatabase/serverless";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || !safeEqual(request.headers.get("authorization") ?? "", `Bearer ${cronSecret}`)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ecosystemUrl = process.env.ENIGMA_ECOSYSTEM_URL ?? "https://enigma-ecosystem.vercel.app";
  const reporterToken = process.env.ENIGMA_ECOSYSTEM_REPORTER_TOKEN;
  if (!reporterToken) return Response.json({ error: "Ecosystem reporter token is not configured." }, { status: 503 });

  const incidents: Array<{ id: string; title: string; description: string; severity: "high" }> = [];
  let status: "healthy" | "degraded" = "healthy";
  try {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured.");
    await neon(process.env.DATABASE_URL)`SELECT 1`;
  } catch {
    status = "degraded";
    incidents.push({
      id: "database-unavailable",
      title: "Neon database unavailable",
      description: "DATABASE_URL is missing or the Neon health check failed.",
      severity: "high",
    });
  }

  try {
    const response = await fetch(`${ecosystemUrl.replace(/\/$/, "")}/api/reports`, {
      method: "POST",
      headers: { Authorization: `Bearer ${reporterToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ project: "enigmeet", name: "EnigmaMeet", status, incidents }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return Response.json({ error: "EnigmaEcosystem rejected the report.", status: response.status }, { status: 502 });
    return Response.json({ reported: true, status });
  } catch {
    return Response.json({ error: "Unable to reach EnigmaEcosystem." }, { status: 502 });
  }
}