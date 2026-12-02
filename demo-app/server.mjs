import http from "node:http";

const PORT = 3100;

const USERS = {
  1: { id: 1, email: "user@example.com", name: "Alice", passwordHash: "hash-of-Passw0rd!" },
  2: { id: 2, email: "bob@example.com", name: "Bob", passwordHash: "hash-of-Secret123" },
};
const BY_EMAIL = Object.fromEntries(Object.values(USERS).map((u) => [u.email, u]));

const LOGIN_PAGE = `<!doctype html>
<html><body>
<h1>Welcome back</h1>
<form>
  <label>Email <input name="email"></label>
  <label>Password <input name="password" type="password"></label>
  <button type="submit">Sign in</button>
</form>
</body></html>`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function send(res, status, body, type = "application/json") {
  res.writeHead(status, { "content-type": type });
  res.end(typeof body === "string" ? body : JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (chunk) => (data += chunk));
    req.on("end", () => {
      try {
        resolve(JSON.parse(data || "{}"));
      } catch {
        resolve({});
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (url.pathname === "/health") return send(res, 200, "ok", "text/plain");

  if (url.pathname === "/login" && req.method === "GET") {
    return send(res, 200, LOGIN_PAGE, "text/html");
  }

  if (url.pathname === "/api/login" && req.method === "POST") {
    const body = await readJson(req);
    try {
      const user = BY_EMAIL[body.email];
      if (user.passwordHash !== `hash-of-${body.password}`) {
        return send(res, 401, { error: "Invalid email or password" });
      }
      return send(res, 200, { token: `tok-${user.id}` });
    } catch (e) {
      return send(res, 500, { error: String(e) });
    }
  }

  if (url.pathname === "/api/orders") {
    await sleep(6000);
    return send(res, 200, [{ id: 1, total: 30 }]);
  }

  if (url.pathname === "/api/cart/total") {
    const items = (url.searchParams.get("items") ?? "").split(",").map(Number);
    const subtotal = items.reduce((a, b) => a + b, 0);
    const withVat = subtotal * 1.2 * 1.2;
    return send(res, 200, { subtotal, total: Math.round(withVat * 100) / 100 });
  }

  const userMatch = url.pathname.match(/^\/api\/users\/(\d+)$/);
  if (userMatch) {
    if (!req.headers.authorization) return send(res, 401, { error: "Unauthorized" });
    const user = USERS[userMatch[1]];
    if (!user) return send(res, 404, { error: "Not found" });
    return send(res, 200, { id: user.id, email: user.email, name: user.name });
  }

  return send(res, 404, { error: "Not found" });
});

server.listen(PORT, () => console.log(`demo app on http://localhost:${PORT}`));
