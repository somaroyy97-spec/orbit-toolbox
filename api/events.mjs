const counts = new Map();
let minute = 0;
export async function POST(request) {
  const now = Math.floor(Date.now() / 60000);
  if (now !== minute) {
    counts.clear();
    minute = now;
  }
  if (
    !request.headers.get("content-type")?.startsWith("application/json") ||
    Number(request.headers.get("content-length")) > 128
  )
    return new Response(null, { status: 400 });
  const ip = request.headers.get("x-vercel-forwarded-for") || "local";
  const count = counts.get(ip) || 0;
  if (count >= 20 || counts.size >= 4096)
    return new Response(null, { status: 429 });
  counts.set(ip, count + 1);
  const data = await request.json().catch(() => null);
  if (!["launch", "script", "promise", "tool"].includes(data?.event))
    return new Response(null, { status: 400 });
  console.log(JSON.stringify({ event: "orbit." + data.event, version: 4 }));
  return new Response(null, { status: 204 });
}
