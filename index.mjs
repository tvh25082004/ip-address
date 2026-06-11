import express from "express";

const app = express();

function isPrivateIP(ip) {
  if (!ip) return true;
  const normalized = ip.replace(/^::ffff:/, "");
  if (normalized === "::1" || normalized === "127.0.0.1" || normalized === "localhost") return true;
  return /^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/.test(normalized);
}

app.get("/", async (req, res) => {
  const ip =
    req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
    req.socket.remoteAddress;

  if (isPrivateIP(ip)) {
    return res.status(400).send(
      "Không thể xác định vị trí từ IP local (" + ip + ").\n" +
      "Hãy deploy lên hosting thật (Vercel, Render, v.v.) hoặc dùng URL public để hoạt động."
    );
  }

  try {
    const geoRes = await fetch(`http://ip-api.com/json/${ip}?fields=status,lat,lon,country,city,query`);
    const geo = await geoRes.json();

    if (geo.status !== "success") {
      return res.status(400).send(JSON.stringify(geo, null, 2));
    }

    const mapsUrl = `https://www.google.com/maps?q=${geo.lat},${geo.lon}`;
    console.log(`[${geo.country}, ${geo.city}] ${ip} -> ${geo.lat},${geo.lon}`);
    return res.redirect(mapsUrl);
  } catch (err) {
    return res.status(500).send(`Lỗi: ${err.message}`);
  }
});

app.listen(9999, () => {
  console.log("Running on http://localhost:9999");
});
