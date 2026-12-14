const dominios = {
  google: new Set([
    "maps.google.com",
    "maps.google.com.br",
    "google.com",
    "www.google.com",
    "www.google.com.br",
    "maps.app.goo.gl",
    "goo.gl",
  ]),
  waze: new Set(["waze.com", "www.waze.com", "ul.waze.com"]),
};

export function destinoMapa(
  url: string,
  endereco: string,
  servico: keyof typeof dominios,
) {
  const destino = URL.parse(url);
  if (
    !destino ||
    destino.protocol !== "https:" ||
    destino.port ||
    destino.username ||
    destino.password ||
    !dominios[servico].has(destino.hostname)
  )
    return null;
  if (
    ["google.com", "www.google.com", "www.google.com.br", "goo.gl"].includes(
      destino.hostname,
    ) &&
    !/^\/maps(?:\/|$)/.test(destino.pathname)
  )
    return null;
  const parametro = servico === "waze" ? "ll" : "daddr";
  // A latitude do stand da Via Binário do Porto veio positiva na fonte.
  if (
    endereco.startsWith("Via Binário do Porto, 778,") &&
    destino.searchParams.get(parametro) === "22.89721,-43.20472"
  ) {
    destino.searchParams.set(parametro, "-22.89721,-43.20472");
  }
  return destino.toString();
}
