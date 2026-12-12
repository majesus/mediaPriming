// Genera las siluetas ilustrativas por defecto (4 orientaciones × 3 categorías).
// Son marcadores de posición originales: para replicar el estudio deben sustituirse por fotografías reales.
import { writeFileSync, mkdirSync } from "node:fs";
const out = new URL("../assets/primes/", import.meta.url);
mkdirSync(out, { recursive: true });
const tonos = { pareja: "#5B6B86", yo: "#6B8F71", desconocidos: "#8A7A5C" };
const formas = {
  frontal: c => `<path d="M60 500C60 370 130 305 200 295C270 305 340 370 340 500Z" fill="${c}"/><rect x="172" y="225" width="56" height="75" fill="${c}"/><circle cx="200" cy="170" r="80" fill="${c}"/>`,
  perfil: c => `<path d="M70 500C70 375 135 310 205 300C275 310 335 375 335 500Z" fill="${c}"/><rect x="165" y="225" width="58" height="80" fill="${c}"/><ellipse cx="195" cy="170" rx="72" ry="86" fill="${c}"/><path d="M255 150L292 188L256 204Z" fill="${c}"/>`,
  pie: c => `<circle cx="200" cy="72" r="42" fill="${c}"/><rect x="178" y="108" width="44" height="26" fill="${c}"/><rect x="140" y="128" width="120" height="180" rx="34" fill="${c}"/><rect x="104" y="136" width="30" height="150" rx="15" fill="${c}"/><rect x="266" y="136" width="30" height="150" rx="15" fill="${c}"/><rect x="146" y="296" width="49" height="180" rx="18" fill="${c}"/><rect x="205" y="296" width="49" height="180" rx="18" fill="${c}"/>`,
  sentado: c => `<circle cx="168" cy="110" r="40" fill="${c}"/><rect x="148" y="146" width="40" height="24" fill="${c}"/><rect x="122" y="162" width="94" height="170" rx="30" fill="${c}"/><rect x="132" y="312" width="190" height="46" rx="20" fill="${c}"/><rect x="290" y="338" width="44" height="140" rx="16" fill="${c}"/><rect x="96" y="364" width="250" height="14" fill="#B9B2A3"/><rect x="104" y="378" width="14" height="100" fill="#B9B2A3"/>`,
};
for (const [id, c] of Object.entries(tonos))
  for (const [o, f] of Object.entries(formas)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" width="400" height="500" role="img" aria-label="Silueta ilustrativa (${id}, ${o})"><rect width="400" height="500" fill="#E6E0D4"/>${f(c)}</svg>\n`;
    writeFileSync(new URL(`${id}-${o}.svg`, out), svg);
  }
console.log("12 siluetas generadas");
