import { createServer } from "node:http";
import { readFile, realpath } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import { createDevelopmentReload } from "./dev-reload.mjs";

const publicDirectory = path.resolve(
  fileURLToPath(new URL("./public/", import.meta.url)),
);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".json": "application/json; charset=utf-8",
};

// Local server only. GitHub Pages serves the unchanged public/ files.
export function createApp({
  development = false,
  publicRoot = publicDirectory,
  stripeSecretKey = process.env.STRIPE_SECRET_KEY,
  stripeFetch = fetch,
} = {}) {
  const reload = development ? createDevelopmentReload(publicRoot) : undefined;
  const app = createServer(async (request, response) => {
    const requestUrl = new URL(request.url, "http://localhost");
    const testStripeReady =
      typeof stripeSecretKey === "string" &&
      stripeSecretKey.startsWith("sk_test_");
    if (
      requestUrl.pathname === "/api/stripe/status.json" &&
      request.method === "GET"
    ) {
      response.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      response.end(
        JSON.stringify({
          enabled: testStripeReady,
          message: testStripeReady
            ? "Test mode only."
            : "Payments are disabled.",
        }),
      );
      return;
    }
    if (requestUrl.pathname === "/api/stripe/checkout") {
      if (request.method !== "POST") {
        response.writeHead(405, { Allow: "POST" });
        response.end();
        return;
      }
      if (!testStripeReady) {
        response.writeHead(503, { "Content-Type": "application/json" });
        response.end(
          JSON.stringify({ error: "Stripe test mode is not configured." }),
        );
        return;
      }
      const originHost = request.headers.origin
        ? new URL(request.headers.origin).hostname
        : "localhost";
      if (!["localhost", "127.0.0.1", "::1"].includes(originHost)) {
        response.writeHead(403);
        response.end();
        return;
      }
      try {
        let body = "";
        for await (const chunk of request) {
          body += chunk;
          if (body.length > 4096) throw new Error("Request too large");
        }
        const parsed = JSON.parse(body);
        const sizes = ["S", "M", "L", "XL"];
        const entries = Object.entries(parsed.items ?? {});
        if (
          !entries.length ||
          entries.length > 4 ||
          entries.some(
            ([size, qty]) =>
              !sizes.includes(size) ||
              !Number.isSafeInteger(qty) ||
              qty < 1 ||
              qty > 20,
          )
        )
          throw new Error("Choose 1 to 20 shirts in valid sizes.");
        const origin = "http://127.0.0.1:" + (request.socket.localPort || 5173);
        const payload = new URLSearchParams({
          mode: "payment",
          success_url: origin + "/bag.html?stripe=success",
          cancel_url: origin + "/bag.html?stripe=cancelled",
          "line_items[0][price_data][currency]": "usd",
          "line_items[0][price_data][unit_amount]": "2800",
          "line_items[0][price_data][product_data][name]":
            "Form white tee (classroom test)",
          "line_items[0][quantity]": String(
            entries.reduce((n, [, q]) => n + q, 0),
          ),
          "metadata[size_quantities]": entries
            .map(([size, qty]) => size + ":" + qty)
            .join(","),
        });
        const stripeResponse = await stripeFetch(
          "https://api.stripe.com/v1/checkout/sessions",
          {
            method: "POST",
            headers: {
              Authorization: "Bearer " + stripeSecretKey,
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: payload,
          },
        );
        const session = await stripeResponse.json();
        if (!stripeResponse.ok || !session.url)
          throw new Error("Stripe could not start the test checkout.");
        response.writeHead(200, {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        });
        response.end(JSON.stringify({ url: session.url }));
      } catch (error) {
        response.writeHead(400, {
          "Content-Type": "application/json; charset=utf-8",
        });
        response.end(
          JSON.stringify({
            error: error.message || "Invalid checkout request.",
          }),
        );
      }
      return;
    }
    if (!["GET", "HEAD"].includes(request.method)) {
      response.writeHead(405, { Allow: "GET, HEAD" });
      response.end("This demo serves files; it does not accept orders.");
      return;
    }
    try {
      const pathname = decodeURIComponent(
        new URL(request.url, "http://localhost").pathname,
      );
      if (reload?.handle(pathname, request, response)) return;
      const segments = pathname.split("/");
      if (
        segments.some((segment) => segment.startsWith(".")) ||
        pathname.includes("\\") ||
        pathname.includes("\0")
      ) {
        response.writeHead(404);
        response.end("File not found");
        return;
      }
      const filename = path.resolve(
        publicRoot,
        `.${pathname.endsWith("/") ? `${pathname}index.html` : pathname}`,
      );
      const resolvedRoot = await realpath(publicRoot);
      const resolvedFile = await realpath(filename);
      if (!resolvedFile.startsWith(`${resolvedRoot}${path.sep}`)) {
        response.writeHead(404);
        response.end("File not found");
        return;
      }
      const content = await readFile(resolvedFile);
      const servedContent =
        reload && path.extname(filename) === ".html"
          ? reload.inject(content)
          : content;
      response.writeHead(200, {
        "Content-Type":
          types[path.extname(filename)] ?? "application/octet-stream",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      response.end(request.method === "HEAD" ? undefined : servedContent);
    } catch (error) {
      response.writeHead(error instanceof URIError ? 400 : 404);
      response.end(
        error instanceof URIError ? "Invalid file path" : "File not found",
      );
    }
  });
  app.on("close", () => reload?.close());
  return app;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const port = Number(process.env.PORT ?? 5173);
  const host = process.env.HOST ?? "127.0.0.1";
  const development = process.argv.includes("--dev");
  const app = createApp({ development });
  app.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      console.error(
        `Port ${port} is already in use. Stop the other preview or choose another PORT.`,
      );
    } else {
      console.error(error.message);
    }
    process.exitCode = 1;
  });
  app.listen(port, host, () => {
    console.log(`Brand studio: http://${host}:${port}`);
    console.log(
      development
        ? "Development mode: save public/ files to refresh the browser automatically."
        : "Plain preview mode: refresh the browser yourself after saving files.",
    );
    console.log(
      "Press Ctrl+C to stop. Local changes do not publish to GitHub Pages.",
    );
  });
}
