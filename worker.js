const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS }
  });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }

    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return json({
        ok: true,
        musicConfigured: Boolean(env.AUDD_API_KEY),
        safeBrowsing: "Disabled"
      });
    }

    if (request.method === "POST" && url.pathname === "/api/music/recognize") {
      if (!env.AUDD_API_KEY) {
        return json({ error: "AudD API key not configured." }, 503);
      }

      try {
        const form = await request.formData();
        form.append("api_token", env.AUDD_API_KEY);
        form.append("return", "apple_music,spotify");

        const response = await fetch("https://api.audd.io/", {
          method: "POST",
          body: form
        });

        return new Response(await response.text(), {
          status: response.status,
          headers: { "Content-Type": "application/json", ...CORS }
        });
      } catch {
        return json({ error: "Music recognition request failed." }, 502);
      }
    }

    if (url.pathname === "/api/safebrowsing/check") {
      return json({
        threat: false,
        unverified: true,
        reason: "Safe Browsing is currently disabled."
      });
    }

    return json({ error: "Not found" }, 404);
  }
};
