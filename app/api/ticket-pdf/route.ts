import { getSession } from "@/lib/session";
import { getUserTicket } from "@/lib/user-ticket";
import { parseTicketLink } from "@/lib/ticketPreview";

export async function GET() {
  const session = await getSession();
  if (!session) return new Response(null, { status: 401 });

  const ticket = await getUserTicket(session.uid, session.email);
  const embed = parseTicketLink(ticket?.ticketUrl)?.embed;
  const id = embed?.match(
    /^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)/,
  )?.[1];
  if (!id) return new Response(null, { status: 404 });

  const res = await fetch(
    `https://drive.google.com/uc?export=download&id=${id}`,
    { cache: "no-store" },
  );
  if (!res.ok || res.headers.get("content-type")?.includes("text/html")) {
    return new Response(null, { status: 502 });
  }

  return new Response(res.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": "inline",
      "Cache-Control": "private, max-age=3600",
      Vary: "Cookie",
    },
  });
}
