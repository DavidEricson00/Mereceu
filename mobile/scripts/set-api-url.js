
import os from "node:os";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.resolve(__dirname, "../.env");
const PORT = 3000;

const interfaces = os.networkInterfaces();

const ips = Object.entries(interfaces).flatMap(([name, addresses]) =>
  (addresses ?? [])
    .filter(
      (address) =>
        !address.internal &&
        (address.family === "IPv4" || address.family === 4)
    )
    .map((address) => ({ name, ip: address.address }))
);

const isPrivateIP = (ip) =>
  ip.startsWith("192.168.") ||
  ip.startsWith("10.") ||
  /^172\.(1[6-9]|2\d|3[01])\./.test(ip);

const preferred = /wi-?fi|wireless|ethernet/i;

const candidates = ips
  .filter(({ ip }) => isPrivateIP(ip))
  .sort(
    (a, b) =>
      Number(preferred.test(b.name)) - Number(preferred.test(a.name))
  );

if (candidates.length === 0) {
  console.error("Nenhum IPv4 privado encontrado.");
  process.exit(1);
}

const ip = candidates[0].ip;
const url = `http://${ip}:${PORT}`;

let env = fs.existsSync(ENV_PATH)
  ? fs.readFileSync(ENV_PATH, "utf8")
  : "";

if (/^EXPO_PUBLIC_API_URL=.*$/m.test(env)) {
  env = env.replace(
    /^EXPO_PUBLIC_API_URL=.*$/m,
    `EXPO_PUBLIC_API_URL=${url}`
  );
} else {
  env += `${env && !env.endsWith("\n") ? "\n" : ""}EXPO_PUBLIC_API_URL=${url}\n`;
}

fs.writeFileSync(ENV_PATH, env);

console.log(`IP local: ${ip}`);
console.log(`API URL: ${url}`);
console.log("Arquivo .env atualizado!");
