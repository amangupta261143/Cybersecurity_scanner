import { createFileRoute } from "@tanstack/react-router";
import { analyzePassword } from "@/lib/password";

export const Route = createFileRoute("/api/analyze")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Invalid JSON" }, { status: 400 });
        }
        const pw = (body as { password?: unknown })?.password;
        if (typeof pw !== "string" || pw.length > 256) {
          return Response.json({ error: "password must be a string up to 256 chars" }, { status: 400 });
        }
        return Response.json(analyzePassword(pw), { headers: { "Cache-Control": "no-store" } });
      },
    },
  },
});
