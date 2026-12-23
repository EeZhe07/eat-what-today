import type { Problem } from "@/lib/places";

/** Google normally answers in under a second, so a silent request is better asked again. */
const WAIT_MS = 5000;

/**
 * The only file that touches the Google key. It runs on our server, so the key never
 * reaches anyone's phone. Nothing Google sends is saved.
 */
export async function askGoogle<T>(path: string, fields: string, body?: object): Promise<T | null | { problem: Problem }> {
  const key = process.env.GOOGLE_MAPS_API_KEY?.trim();
  if (!key) return { problem: "setup" };
  const send = () =>
    fetch(`https://places.googleapis.com/v1/${path}`, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": fields },
      body: body && JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(WAIT_MS),
    });
  const silent = (e: unknown) => {
    console.error(`No answer from Google: ${e instanceof Error ? `${e.name} ${(e.cause as { code?: string } | undefined)?.code ?? ""}` : ""}`);
    return null;
  };
  const res = (await send().catch(silent)) ?? (await send().catch(silent));
  if (!res) return { problem: "down" };
  if (res.ok) return (await res.json()) as T;
  const why = await res.text().catch(() => "");
  // A shop Google no longer knows.
  if (!body && (res.status === 404 || (res.status === 400 && !why.includes("API_KEY")))) return null;
  console.error(`Google said no: ${res.status} ${why.replaceAll(key, "[key]").slice(0, 300)}`);
  if (res.status === 429) return { problem: "limit" };
  return { problem: res.status === 403 || why.includes("API_KEY") ? "setup" : "down" };
}

export const reply = (data: object, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

export const failed = (answer: unknown): answer is { problem: Problem } =>
  !!answer && typeof answer === "object" && "problem" in answer;
