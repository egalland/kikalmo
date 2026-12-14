import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";
import { SITE_ORIGIN } from "../lib/seo";
import { profileRedirect } from "../lib/profile-redirect";

const policy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  // Vinext emits inline bootstrap scripts and styles for the server-rendered application.
  "script-src 'self' 'unsafe-inline'",
  "script-src-attr 'none'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "frame-src https://www.youtube-nocookie.com",
  "connect-src 'self'",
  "form-action 'self'",
].join('; ');

function secureResponse(response: Response, path?: string) {
  if (response.status === 101 || import.meta.env.DEV) return response;
  const result = new Response(response.body, response);
  result.headers.set('X-Content-Type-Options', 'nosniff');
  if (path?.startsWith('/api/')) result.headers.set('X-Robots-Tag', 'noindex, nosnippet');
  if (path === '/mot-du-jour' || path === '/mot-du-jour/') result.headers.set('Cache-Control', 'private, no-store');
  result.headers.set('Strict-Transport-Security', 'max-age=31536000');
  if (!result.headers.has('Referrer-Policy')) {
    result.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  }
  if (result.headers.get('Content-Type')?.startsWith('text/html')) {
    result.headers.set('Content-Security-Policy', policy);
    result.headers.set('X-Frame-Options', 'DENY');
  }
  return result;
}

export default {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    const url = new URL(request.url);
    if (url.hostname === "www.kikalmo.fr") {
      return secureResponse(Response.redirect(SITE_ORIGIN + url.pathname + url.search, 308));
    }
    const redirect = await profileRedirect(request, env.DB);
    if (redirect) return secureResponse(redirect);

    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return { status: "request_context_expired", message: "This request has expired. Please try again." };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    return secureResponse(await runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx)), url.pathname);
  },
};
