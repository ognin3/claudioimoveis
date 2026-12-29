import type { Resumo, Marca, Modelo, Formato } from "./campanha";

export async function criarArte(
  canvas: HTMLCanvasElement,
  imagem: string,
  r: Resumo,
  marca: Marca,
  modelo: Modelo,
  formato: Formato,
  foco?: { x: number; y: number },
) {
  const foto = new Image();
  foto.crossOrigin = "anonymous";
  foto.src = imagem;
  const css = getComputedStyle(document.documentElement);
  const sans = css.getPropertyValue("--font-manrope").trim() || "Arial";
  const serif = css.getPropertyValue("--font-fraunces").trim() || "Georgia";
  await Promise.all([
    foto.decode(),
    document.fonts.load(`600 40px ${sans}`),
    document.fonts.load(`500 50px ${serif}`),
    document.fonts.load(`italic 500 100px ${serif}`),
  ]);
  canvas.width = 1080;
  const story = formato === "Stories";
  const h = (canvas.height = story ? 1920 : 1350);
  const ctx = canvas.getContext("2d")!;
  const ouro = "#f2ce8c",
    claro = "#fffaf0",
    escuro = "#111613",
    marrom = "#744925";
  const topo = story ? 260 : 65;
  const pe = h - (story ? 365 : 62);
  const papel = modelo === "Planta";
  const tinta = papel ? escuro : claro;
  const cor = papel ? marrom : ouro;
  function texto(
    s: string,
    x: number,
    y: number,
    t: number,
    max: number,
    fill = tinta,
    estilo = "600",
    fonte = sans,
    esp = 0,
  ) {
    ctx.letterSpacing = `${esp}px`;
    ctx.font = `${estilo} ${t}px ${fonte}`;
    if (ctx.measureText(s).width > max)
      ctx.font = `${estilo} ${(t * max) / ctx.measureText(s).width}px ${fonte}`;
    ctx.fillStyle = fill;
    ctx.fillText(s, x, y, max);
    ctx.letterSpacing = "0px";
  }
  function fotoEm(
    x: number,
    y: number,
    w: number,
    a: number,
    raios: number | number[] = 0,
  ) {
    const k = Math.max(w / foto.naturalWidth, a / foto.naturalHeight);
    const largura = foto.naturalWidth * k,
      altura = foto.naturalHeight * k;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, a, raios);
    ctx.clip();
    ctx.drawImage(
      foto,
      x - (largura - w) * (foco?.x ?? 0.5),
      y - (altura - a) * (foco?.y ?? 0.5),
      largura,
      altura,
    );
    ctx.restore();
  }
  function marcaTopo() {
    ctx.save();
    ctx.translate(71, topo);
    ctx.scale(1.77, 1.77);
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = cor;
    ctx.stroke(
      new Path2D(
        "M2 43V18l13-7v32M8 43V22l7-4M21 43V3l12 7v33M27 43V13l6 4M39 43V20l4 2.5V43",
      ),
    );
    ctx.restore();
    texto("Cláudio", 169, topo + 51, 63, 224, tinta, "500", serif, -2);
    texto("IMÓVEIS", 188, topo + 81, 21, 201, cor, "800", sans, 7);
    ctx.textAlign = "right";
    texto(
      r.fase.toLocaleUpperCase("pt-BR"),
      1006,
      topo + 38,
      25,
      525,
      tinta,
      "800",
      sans,
      4,
    );
    texto(r.regiao, 1006, topo + 83, 36, 530, cor, "italic 500", serif);
    ctx.textAlign = "left";
  }
  function rodape(acao: string) {
    ctx.fillStyle = papel ? escuro : ouro;
    ctx.beginPath();
    ctx.roundRect(72, pe - 153, 450, 88, 44);
    ctx.fill();
    texto(acao, 111, pe - 98, 32, 315, papel ? claro : escuro, "800");
    ctx.save();
    ctx.translate(459, pe - 113);
    ctx.lineWidth = 4;
    ctx.strokeStyle = papel ? claro : escuro;
    ctx.stroke(new Path2D("M-11 15L14 -10M-8 -10H14V12"));
    ctx.restore();
    ctx.textAlign = "right";
    texto("WHATSAPP", 1006, pe - 129, 22, 399, cor, "800", sans, 4);
    texto(marca.whatsappExibicao, 1006, pe - 74, 45, 443, tinta, "600", sans, -1);
    texto(marca.creci, 1006, pe, 25, 434, tinta, "700", sans, 2);
    ctx.textAlign = "left";
    texto("Imagem ilustrativa. Consulte disponibilidade.", 72, pe, 24, 588, tinta, "500");
  }
  ctx.fillStyle = papel ? "#f8f1df" : escuro;
  ctx.fillRect(0, 0, 1080, h);
  if (modelo === "Apresentação") {
    fotoEm(0, 0, 1080, h);
    const sombra = ctx.createLinearGradient(0, 0, 0, h);
    for (const [p, a] of [
      [0, 0.84],
      [(topo + 95) / h, 0.58],
      [(topo + 315) / h, 0.02],
      [(pe - 655) / h, 0.12],
      [(pe - 455) / h, 0.74],
      [(pe - 220) / h, 0.95],
      [1, 1],
    ]) {
      sombra.addColorStop(p, `rgba(8,14,13,${a})`);
    }
    ctx.fillStyle = sombra;
    ctx.fillRect(0, 0, 1080, h);
    const palavras = r.nome.split(" ");
    let corte = 0;
    for (let i = 1; i < palavras.length; i++) {
      if (
        Math.abs(palavras.slice(0, i).join(" ").length - r.nome.length / 2) <
        Math.abs(palavras.slice(0, corte).join(" ").length - r.nome.length / 2)
      )
        corte = i;
    }
    texto(
      palavras.slice(0, corte).join(" "),
      68,
      pe - 465,
      125,
      945,
      claro,
      "600",
      sans,
      -5,
    );
    texto(
      palavras.slice(corte).join(" "),
      63,
      pe - 305,
      164,
      940,
      ouro,
      "italic 500",
      serif,
      -5,
    );
    texto(r.opcao, 76, pe - 225, 40, 916, claro, "600");
    rodape("Ver condições");
  } else if (papel) {
    const y = topo + 148;
    fotoEm(0, y, 1010, pe - y - 499, [0, 162, 0, 0]);
    texto(
      r.nome.toLocaleUpperCase("pt-BR"),
      73,
      pe - 430,
      26,
      910,
      marrom,
      "800",
      sans,
      5,
    );
    texto(r.quartos, 65, pe - 286, 129, 939, escuro, "italic 500", serif, -5);
    texto(
      [r.planta, r.area].filter(Boolean).join("   /   "),
      76,
      pe - 216,
      41,
      910,
      escuro,
      "600",
      sans,
      -1,
    );
    rodape("Pedir a planta");
  } else {
    ctx.save();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#f2ce8c38";
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(880, topo + 770, 375 + i * 23, 0, 2 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();
    texto("Vamos marcar", 65, topo + 249, 108, 944, claro, "500", sans, -5);
    texto("uma visita?", 64, topo + 384, 135, 940, ouro, "italic 500", serif, -4);
    fotoEm(72, topo + 443, 936, pe - topo - 805, [0, 0, 128, 0]);
    texto(r.nome, 72, pe - 277, 63, 942, claro, "500", serif, -1);
    texto(
      [r.quartos, r.area].filter(Boolean).join("   /   "),
      75,
      pe - 220,
      35,
      913,
      ouro,
      "600",
    );
    rodape("Ver horários");
  }
  marcaTopo();
}
