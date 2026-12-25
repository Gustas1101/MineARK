/* ==== [ajudante] ==== */
/* Apoio: ícones dos itens novos, botões de toque, textos de ajuda e o guia "Próximos passos" (aba Tarefas). */

/* ---------- ícones (32x32, no estilo de ICON) ---------- */
{
  const cabo = (x, y, w, h, a, c = "#7a5330") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" fill="${c}" transform="rotate(${a} 16 16)"/>`;
  const gira = (a, b) => `<g transform="rotate(${a} 16 16)">${b}</g>`;
  /* rocha com veios: cada minério tem cor E forma de veio próprias */
  const rocha = (veio, r = "#7d7a74", l = "#a19d95") => svg(`<path d="M3 22l4-11 9-6 9 5 4 10-6 7H9z" fill="${r}"/><path d="M7 11l9-6 9 5-8 4z" fill="${l}"/><path d="M17 14l8-4 4 10-6 7h-4z" fill="#000" opacity=".14"/>${veio}`);
  const lingote = (c, l, e, extra = "") => svg(`<path d="M3 23l4-9h15l7 6-3 6H6z" fill="${e}"/><path d="M7 14l3-4h13l-1 4z" fill="${l}"/><path d="M7 14h15l3 12H4z" fill="${c}"/><path d="M22 14l1-4 6 11-4 5z" fill="${e}"/><path d="M9.5 17h10l1.2 5.5H8z" fill="${e}" opacity=".45"/>${extra}`);
  const dupla = (c, l, e, extra = "") => svg(`<path d="M9 5h12l3 8H6z" fill="${c}"/><path d="M9 5l2-2h11l-1 2z" fill="${l}"/><path d="M21 5l1-2 5 8-3 2z" fill="${e}"/><path d="M4 16h11l2 11H1z" fill="${c}"/><path d="M4 16l1.5-2h10L15 16z" fill="${l}"/><path d="M19 16h9l3 11H17z" fill="${c}"/><path d="M19 16l1-2h8v2z" fill="${l}"/><path d="M15 16l2 11h1.4L17 17z" fill="${e}"/>${extra}`);
  const picareta = (c, l, e, extra = "") => svg(gira(20, `<rect x="14.4" y="5" width="3.4" height="25" rx="1.5" fill="#7a5330"/><path d="M1 14C5 5 12 3 16 3s11 2 15 11l-3 .6C25 9.500 20 8.500 16 8.500S7 9.500 4 14.600z" fill="${c}"/><path d="M3 11.500C7 5 12 3 16 3s9 2 13 8.500C24 6.500 20 5.500 16 5.500S8 6.500 3 11.500z" fill="${l}"/><rect x="13" y="2.600" width="6.200" height="7" rx="1" fill="${e}"/>${extra}`));
  const espada = (c, l, g, larg) => svg(gira(45, `<path d="M${16 - larg} 20V3l${larg}-4 ${larg} 4v17z" fill="${c}"/><path d="M16-1v21h-${larg}V3z" fill="${l}"/><rect x="9.500" y="19.500" width="13" height="3" rx="1.500" fill="${g}"/><rect x="14.300" y="22" width="3.400" height="8" fill="#6b4a2c"/><circle cx="16" cy="31" r="2.200" fill="${g}"/>`));
  const peito = (c, l, e, extra = "") => svg(`<path d="M8 4l5 1.500c1 2.500 5 2.500 6 0L24 4l6 5-3 6-3-1.500V28H8V13.500L5 15 2 9z" fill="${c}"/><path d="M8 4l5 1.500c.6 1.500 1.800 2 3 2V28H8V13.500L5 15 2 9z" fill="${l}"/>${extra}<path d="M8 23h16v2.600H8z" fill="${e}"/>`);
  const sela = (c, l, e, extra = "") => svg(`<path d="M4 9c3 0 4 4 8 4h7c4 0 4-5 8-6 2 1 1 5-1 8-2 3-5 4-9 4h-5C7 19 3 15 4 9z" fill="${c}"/><path d="M5 10c3 1 4 4.500 7.500 4.500H19c4 0 5-4 7.500-6" stroke="${l}" stroke-width="1.800" fill="none" stroke-linecap="round"/>${extra}`);
  const estribo = (x, y) => `<path d="M${x} ${y}v5" stroke="#5a3a1c" stroke-width="2"/><path d="M${x - 2.500} ${y + 9.500}v-2.500a2.500 2.500 0 0 1 5 0v2.500z" fill="none" stroke="#c9ccd0" stroke-width="1.600"/>`;
  const cartucho = (c, l, extra = "", x = 0) => `<g transform="translate(${x} 0)"><rect x="6" y="6" width="9" height="16" rx="1.500" fill="${c}"/><rect x="7.200" y="7" width="2.200" height="14" fill="${l}"/><rect x="5.400" y="20.500" width="10.200" height="6" rx="1" fill="#e0b84a"/><rect x="5.400" y="25" width="10.200" height="2" fill="#a5802c"/>${extra}</g>`;
  const zzz = (x, y, c = "#fff", k = 1) => `<path d="M${x} ${y}h${5 * k}l-${5 * k} ${5 * k}h${5 * k}" stroke="${c}" stroke-width="${1.7 * k}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
  const gota = (x, y, c, k = 1) => `<path d="M${x} ${y}c${2.6 * k} ${3 * k} ${3.4 * k} ${5 * k} ${3.4 * k} ${6.4 * k}a${3.4 * k} ${3.4 * k} 0 0 1-${6.8 * k} 0c0-${1.4 * k} ${.8 * k}-${3.4 * k} ${3.4 * k}-${6.4 * k}z" fill="${c}"/>`;

  Object.assign(ICON, {
    minerio_cobre: rocha('<circle cx="11" cy="18" r="3.200" fill="#e07a34"/><circle cx="19" cy="21" r="3.600" fill="#d9773a"/><circle cx="18" cy="11" r="2.400" fill="#f0a060"/><circle cx="10.200" cy="17" r="1" fill="#ffd0a0"/><circle cx="18" cy="19.800" r="1.200" fill="#ffd0a0"/>'),
    minerio_estanho: rocha('<path d="M8 15h5v5H8zM17 17h6v6h-6zM15 8h4v3.500h-4zM12 22h3v3h-3z" fill="#dfe8ec"/><path d="M8 15h5v1.600H8zM17 17h6v1.800h-6zM15 8h4v1.200h-4z" fill="#fff"/>', "#5f6468", "#83898d"),
    minerio_ferro: rocha('<path d="M5 20l6-3 4 3 6-4 7 2M8 25l6-1 5 1 5-3M9 11l6 1 6-3" stroke="#c4602c" stroke-width="2.800" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="M5 19.300l6-3 4 3 6-4" stroke="#ee9a5c" stroke-width="1" fill="none"/>', "#6a5650", "#8c746b"),
    minerio_ouro: rocha('<path d="M8 19l3-4 4 1 1 4-4 3zM18 21l3-4 4 1-1 5-4 1zM14 10l4-3 3 2-3 3z" fill="#f2c62e"/><path d="M8 19l3-4 4 1-4 2zM18 21l3-4 4 1-4 2z" fill="#fff0a0"/><path d="M26 3v6M23 6h6" stroke="#fff6c8" stroke-width="1.600" stroke-linecap="round"/>'),
    minerio_titanio: rocha('<path d="M8 23l3-10 3 9zM17 24l4-12 3 9zM14 12l5-6 1 5z" fill="#9fc0f2"/><path d="M8 23l3-10 .6 9.700zM17 24l4-12v10.500zM14 12l5-6-1.500 5.500z" fill="#e2eeff"/>', "#3f4656", "#5e6880"),
    obsidiana: svg('<path d="M6 27L4 17 12 4l8 3 8 11-4 9z" fill="#2a2038"/><path d="M12 4l2 13-10 0z" fill="#4c3d66"/><path d="M12 4l8 3-6 10z" fill="#7c68a6"/><path d="M20 7l8 11-14-1z" fill="#3a2f52"/><path d="M14 17l14 1-4 9z" fill="#1b1426"/><path d="M13 7l3.500 1.500-2 4z" fill="#efe8ff"/>'),
    carvao: svg('<path d="M3 22l3-7 7-2 5 4-1 8-7 3z" fill="#3a3a42"/><path d="M6 15l7-2 5 4-8 2z" fill="#7b7b87"/><path d="M14 14l3-8 7-1 5 6-3 8-7 1z" fill="#2e2e35"/><path d="M17 6l7-1 5 6-8 1z" fill="#6c6c78"/><path d="M17 25l3-5 7 0 2 5-5 3z" fill="#45454e"/><path d="M20 20l7 0-3 2.500z" fill="#8d8d99"/><path d="M19 7.500l3-.6" stroke="#b9b9c4" stroke-width="1.400" stroke-linecap="round"/>'),
    enxofre: svg('<path d="M2 26c3-7 8-11 13-11s11 5 15 11c-8 3-20 3-28 0z" fill="#d6c02c"/><path d="M6 23c3-4 6-6 9-6 3 0 5 1 7 3-5-1-11 0-16 3z" fill="#f5ea6a"/><path d="M12 16l2-9 5-2 3 10-5 3z" fill="#f2e04a"/><path d="M14 7l5-2-2 13-2-1z" fill="#fff8a8"/><path d="M22 18l2-6 4 3-1 6z" fill="#e6d23a"/>'),
    salitre: svg('<path d="M4 25l24 0-3 3H7z" fill="#8d877b"/><path d="M6 25l2-9 4 9zM11 25l3-17 5 17zM18 25l5-13 4 13z" fill="#f4f1e8"/><path d="M8 16l4 9H9zM14 8l5 17h-4zM23 12l4 13h-4z" fill="#cfc9b8"/><path d="M5 8h3M6.500 6.500v3M25 6h3M26.500 4.500v3" stroke="#fff" stroke-width="1.300" stroke-linecap="round"/>'),
    cristal: svg('<path d="M12 27L9 11l5-8 5 8-1 16z" fill="#8a6cf0"/><path d="M14 3l5 8-5 2-5-2z" fill="#d9ccff"/><path d="M9 11l5 2v14h-2z" fill="#b39bff"/><path d="M19 27l1-11 4-4 4 5-3 10z" fill="#6f50d8"/><path d="M24 12l4 5-4 1.500-4-2.500z" fill="#c9b8ff"/><path d="M4 27l0-8 3-3 3 4 1 7z" fill="#a58af8"/><path d="M4 19l3-3 3 4-3 1z" fill="#e6deff"/>'),
    latex: svg('<path d="M12 1l9 0-3 9-4 0z" fill="#8a6a48"/><path d="M12 5l8-2" stroke="#5e452c" stroke-width="1.600"/>' + gota(16, 8, "#fffdf4", .85) + '<path d="M5 18h22l-3 11H8z" fill="#9c6b3a"/><path d="M5 18h22l-1 3.500H6z" fill="#7a5330"/><ellipse cx="16" cy="18" rx="11" ry="2.800" fill="#fffdf4"/><ellipse cx="14" cy="17.500" rx="4" ry="1" fill="#ddd8c8"/>'),
    cipo_sono: svg('<path d="M7 30C5 22 14 21 13 14S20 7 24 2" stroke="#4d7a35" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M13 16c-6 1-9-2-10-6 5-1 9 1 10 6zM15 11c1-5 5-6 9-4-1 4-5 6-9 4z" fill="#6fa548"/><g fill="#8b66d6"><circle cx="21" cy="17" r="3.600"/><circle cx="27" cy="17.500" r="3.200"/><circle cx="24" cy="22.500" r="3.600"/><circle cx="21.500" cy="13" r="2"/></g><circle cx="24.300" cy="18.600" r="2" fill="#f3dc6a"/><circle cx="20" cy="16" r="1" fill="#cbb4f8"/>'),
    folhas: svg('<path d="M4 25C2 14 9 7 20 6c1 11-5 19-16 19z" fill="#4c9338"/><path d="M4 25C8 17 13 11 20 6" stroke="#a6dc80" stroke-width="1.500" fill="none"/><path d="M13 28c-1-9 5-15 16-15 0 10-6 16-16 15z" fill="#6dbb4f"/><path d="M13 28c4-6 9-11 16-15" stroke="#d2f2b4" stroke-width="1.500" fill="none"/>'),
    castanha: svg('<path d="M3 19c0-7 5-12 11-11 5 1 7 5 5 9-3 6-9 9-13 7-2-1-3-3-3-5z" fill="#6b3f20"/><path d="M5 18c1-5 5-8 9-7" stroke="#b07a48" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M14 23c2-7 8-11 13-8 3 3 2 9-3 12-5 2-11 1-10-4z" fill="#8a5a30"/><path d="M17 23c1-4 4-6 8-6 1 3-1 6-4 7-2 .8-4 .6-4-1z" fill="#f4e6c4"/>'),
    insetos: svg('<g stroke="#4a3216" stroke-width="1.500" stroke-linecap="round"><path d="M10 12L5 9M9 16H3M10 20l-5 4M20 12l5-3M21 16h7M20 20l5 4M13 7l-3-5M17 7l3-5"/></g><ellipse cx="15" cy="17.500" rx="6.500" ry="8.500" fill="#8a5a24"/><path d="M15 10v16" stroke="#4a3216" stroke-width="1.300"/><ellipse cx="12.300" cy="15" rx="1.600" ry="3.200" fill="#d29a4c"/><ellipse cx="15" cy="8.500" rx="4" ry="3" fill="#4a3216"/><circle cx="26" cy="27" r="2" fill="#a83a2a"/><circle cx="29" cy="26" r="1.500" fill="#a83a2a"/>'),

    borracha: svg('<ellipse cx="16" cy="21" rx="12" ry="7" fill="#1d1b19"/><ellipse cx="16" cy="17" rx="12" ry="7" fill="#46413b"/><ellipse cx="16" cy="16.500" rx="5" ry="2.700" fill="#1d1b19"/><path d="M7 14.500c2-2.500 5-3.500 8-3.500" stroke="#9a9186" stroke-width="1.800" fill="none" stroke-linecap="round"/><path d="M5 22c3 4 7 5 11 5" stroke="#5e574f" stroke-width="1.200" fill="none"/>'),
    tijolo: svg('<path d="M2 17h13v8H2zM17 17h13v8H17zM9 7h14v8H9z" fill="#bb5a38"/><path d="M2 17h13v2.200H2zM17 17h13v2.200H17zM9 7h14v2.200H9z" fill="#e08a62"/><path d="M2 23.500h13V25H2zM17 23.500h13V25H17zM9 13.500h14V15H9z" fill="#8a3c22"/>'),
    pote: svg('<path d="M10 9h12c-1 3 6 5 6 11 0 5-5 9-12 9S4 25 4 20c0-6 7-8 6-11z" fill="#c07a4a"/><path d="M10 9h5c-1 3-6 6-6 11 0 4 2 7 4 8.700C8 28 4 24.500 4 20c0-6 7-8 6-11z" fill="#dd9c6a"/><rect x="8" y="5" width="16" height="4.500" rx="2" fill="#a35f34"/><path d="M5 18l4 3 3.500-3 3.500 3 3.500-3 3.500 3 4-3" stroke="#6e3517" stroke-width="1.800" fill="none"/>'),
    polvora: svg('<path d="M9 11c-6 5-7 17 0 18h14c7-1 6-13 0-18z" fill="#a5855a"/><path d="M9 11c-6 5-7 17 0 18h3c-4-4-3-13 1-18z" fill="#c8a878"/><path d="M8 5l4 2 4-3 4 3 4-2-2 6H10z" fill="#8d6e46"/><rect x="8.500" y="9.500" width="15" height="2.800" rx="1.200" fill="#d8c07a"/><path d="M16 14.500c4 4 4.500 7 2.500 10h-5c-2-3-1.500-6 2.500-10z" fill="#2c2c31"/><path d="M16 19c1.500 2 1.600 3.500.8 5h-1.600c-.8-1.500-.7-3 .8-5z" fill="#ffb03a"/>'),
    lingote_bronze: lingote("#c98a3e", "#f0c078", "#8f5a20"),
    lingote_ferro: lingote("#9da2a8", "#d6dade", "#696e75", '<path d="M8 25l4-1M17 25.300l5-.6" stroke="#b5683c" stroke-width="1.600" stroke-linecap="round"/>'),
    lingote_ouro: lingote("#f0c832", "#fff2a4", "#b88a14", '<path d="M26 2v8M22 6h8" stroke="#fff6c8" stroke-width="1.800" stroke-linecap="round"/>'),
    lingote_aco: dupla("#76828f", "#b8c4d0", "#48525d"),
    lingote_titanio: dupla("#a3bdf0", "#eaf2ff", "#5b78b8", '<path d="M28 1.500v5M25.500 4h5" stroke="#fff" stroke-width="1.500" stroke-linecap="round"/>'),

    dardo_sono: svg('<path d="M7 25L22 10" stroke="#d8c07a" stroke-width="2.200"/><path d="M28 4l-9 3 6 6z" fill="#8a5ce0"/><path d="M28 4l-9 3 3 3z" fill="#c3a4ff"/><circle cx="7" cy="25" r="4" fill="#efe8d8"/><circle cx="6" cy="24" r="1.500" fill="#cbbfa6"/>' + zzz(19, 20, "#cdb4ff", 1.200)),
    flecha_sono: svg('<path d="M4 28L23 9" stroke="#c9b08a" stroke-width="2.600"/><path d="M29 3l-9 3 6 6z" fill="#8a5ce0"/><path d="M29 3l-9 3 3 3z" fill="#c3a4ff"/><path d="M4 28l1-8 4 4zM4 28l8-1-4-4z" fill="#8a5ce0"/>' + zzz(20, 19, "#cdb4ff", 1.200)),
    cartucho_sono: svg(cartucho("#7a55cc", "#b79bf5", "", 0) + '<path d="M18 13h7v9h-7z" fill="#efe8d8"/><path d="M18 17h7v5h-7z" fill="#9a78ea"/><path d="M20.700 13V6h1.600v7z" fill="#c9ccd0"/><rect x="17" y="22" width="9" height="4.500" rx="1" fill="#e0b84a"/>' + zzz(25.500, 4, "#cdb4ff", .9)),
    fumaca_sono: svg('<g fill="#a78be8"><circle cx="10" cy="11" r="5.500"/><circle cx="18" cy="7.500" r="5.500"/><circle cx="24" cy="12.500" r="4.500"/></g><g fill="#d3c2ff"><circle cx="9" cy="9.500" r="2.400"/><circle cx="17" cy="6" r="2.600"/></g><path d="M11 17h10c0 2 4 3 4 7 0 4-4 6-9 6s-9-2-9-6c0-4 4-5 4-7z" fill="#c07a4a"/><rect x="9.500" y="15" width="13" height="3.200" rx="1.500" fill="#8e5230"/><path d="M8 24h16" stroke="#6e3517" stroke-width="1.600"/>'),
    isca_sono: svg('<path d="M25 2v14a7.500 7.500 0 0 1-15 0v-1" stroke="#c9ccd0" stroke-width="2.400" fill="none" stroke-linecap="round"/><path d="M7 18l3-5 4 3z" fill="#c9ccd0"/><circle cx="25" cy="3" r="2" fill="none" stroke="#c9ccd0" stroke-width="1.500"/><circle cx="17.500" cy="22.500" r="6" fill="#8a5ce0"/><circle cx="15.800" cy="20.500" r="2" fill="#cdb4ff"/><path d="M2 27c3-2 5-2 7 0s5 2 7 0 5-2 7 0 4 2 7 0" stroke="#5fb0e0" stroke-width="2" fill="none"/>'),

    besta: svg(gira(45, '<rect x="14" y="4" width="4" height="26" rx="1.500" fill="#7a5330"/><path d="M1 13C5 6 11 5 16 5s11 1 15 8l-2.500 1C25 9.500 20 8.500 16 8.500S7 9.500 3.500 14z" fill="#5a3c20"/><path d="M2.500 13.500L16 19l13.500-5.500" stroke="#efe8d8" stroke-width="1.200" fill="none"/><path d="M16-1l2.400 4.500h-4.800z" fill="#c9ccd0"/><rect x="15.300" y="3" width="1.400" height="16" fill="#e0c898"/><rect x="18" y="20" width="3" height="5" rx="1" fill="#8d9298"/>')),
    espingarda: svg(gira(-35, '<rect x="9" y="11.500" width="24" height="2.500" fill="#6d747c"/><rect x="9" y="14.500" width="24" height="2.500" fill="#454b52"/><rect x="15" y="17" width="9" height="3" rx="1" fill="#8a5a32"/><path d="M-1 17l9-5.500h4V18H9l-8 6z" fill="#8a5a32"/><path d="M-1 17l9-5.500h2L0 19z" fill="#b57e4c"/><path d="M9 18c0 3 3.500 3 3.500 0" stroke="#2f3338" stroke-width="1.300" fill="none"/>')),
    rifle: svg(gira(-35, '<rect x="13" y="14" width="22" height="2" fill="#76828f"/><rect x="8" y="13" width="9" height="4.500" rx="1" fill="#5d6876"/><rect x="8" y="8" width="11" height="3" rx="1.500" fill="#59646f"/><circle cx="19" cy="9.500" r="2" fill="#6fc4f0"/><path d="M10 11v2M16 11v2" stroke="#2a2f36" stroke-width="1.500"/><path d="M-2 16l10-3v4.500H6L-1 23z" fill="#66758a"/><path d="M10 17.500h4l1 5h-4z" fill="#59646f"/><rect x="17" y="16" width="8" height="2.200" rx="1" fill="#8794a6"/>')),
    cartucho: svg(cartucho("#c8402a", "#f08a70", "", -2) + cartucho("#c8402a", "#f08a70", "", 12)),
    espada_bronze: espada("#c98a3e", "#f2c680", "#7a4e1c", 3.200),
    espada_aco: espada("#8796a6", "#e6eef6", "#d9b44a", 2.600),
    picareta_bronze: picareta("#c07e32", "#f0c078", "#8f5a20"),
    picareta_ferro: picareta("#8b9097", "#dde1e5", "#5d6269"),
    picareta_aco: picareta("#4e5a67", "#93a2b2", "#c94a34"),
    picareta_titanio: picareta("#7f9fe6", "#eaf2ff", "#e6c04a"),
    machado_ferro: svg(gira(25, '<g transform="translate(-2 1)"><rect x="13" y="2" width="3.600" height="28" rx="1.500" fill="#7a5330"/><path d="M12 4h6c3 0 6-2 9-3 2 5 2 11 0 16-3-2-6-3-9-3h-6z" fill="#9aa0a7"/><path d="M27 1c2 5 2 11 0 16l-2.500-1.500c1.500-4 1.500-9 0-13.500z" fill="#eef1f4"/><rect x="11.500" y="6" width="6.500" height="6" fill="#5d6269"/></g>')),

    sela_leve: sela("#b5794a", "#e8b98a", "#7a4c28", '<path d="M15 19v6" stroke="#7a4c28" stroke-width="2.200"/><path d="M12.300 29v-2a2.700 2.700 0 0 1 5.400 0v2z" fill="none" stroke="#c9ccd0" stroke-width="1.700"/>'),
    sela_carga: sela("#8a5a34", "#c4915f", "#5a3a1c", '<rect x="2" y="17" width="12" height="12" rx="2" fill="#a88252"/><rect x="18" y="17" width="12" height="12" rx="2" fill="#a88252"/><path d="M2 21h12M18 21h12" stroke="#6b4a28" stroke-width="2"/><rect x="6.500" y="20" width="3" height="4" fill="#e0c070"/><rect x="22.500" y="20" width="3" height="4" fill="#e0c070"/><rect x="8" y="3" width="15" height="6.500" rx="3" fill="#d8c090"/><path d="M12 3v6.500M19 3v6.500" stroke="#8a6a3a" stroke-width="1.500"/>'),
    sela_reforcada: sela("#5a4a42", "#8d776a", "#2f2622", '<path d="M7 16l8 3.500L24 16l1 9-9.500 5L6 25z" fill="#9aa3ad"/><path d="M7 16l8 3.500V30L6 25z" fill="#cdd4db"/><g fill="#4a525b"><circle cx="9" cy="20" r="1.200"/><circle cx="9" cy="24.500" r="1.200"/><circle cx="22" cy="20" r="1.200"/><circle cx="22" cy="24.500" r="1.200"/></g><path d="M26 2l2 6-4-2z" fill="#cdd4db"/>'),
    arreio_agua: svg('<ellipse cx="16" cy="13" rx="11" ry="8.500" fill="none" stroke="#3f8f9c" stroke-width="4"/><path d="M6.500 9.500C9 6 12 5 16 5" stroke="#9fe0e8" stroke-width="1.600" fill="none" stroke-linecap="round"/><path d="M16 5v16.500M5.500 13h21" stroke="#2c6a75" stroke-width="2.600"/><circle cx="16" cy="13" r="3.400" fill="#e0b84a"/><circle cx="16" cy="13" r="1.400" fill="#2c6a75"/><path d="M2 27c3-2.500 5-2.500 7 0s5 2.500 7 0 5-2.500 7 0 4 2.500 7 0" stroke="#5fb0e0" stroke-width="2.400" fill="none" stroke-linecap="round"/>'),

    roupa_couro: peito("#80522d", "#a8713f", "#4f3018", '<path d="M16 8v15" stroke="#4f3018" stroke-width="1.500"/><path d="M13.500 10.500l5 2.500M18.500 10.500l-5 2.500M13.500 15.500l5 2.500M18.500 15.500l-5 2.500" stroke="#e8cfa0" stroke-width="1.200"/>'),
    armadura_bronze: peito("#b87a30", "#eab868", "#7a4a16", '<circle cx="16" cy="15" r="4" fill="#7a4a16"/><circle cx="16" cy="15" r="2.400" fill="#ffdf9a"/>'),
    armadura_ferro: peito("#83898f", "#c3c8cd", "#4c5157", '<path d="M8.500 14.500h15M8.500 19h15" stroke="#4c5157" stroke-width="1.500"/><g fill="#4c5157"><circle cx="11" cy="11" r="1.100"/><circle cx="21" cy="11" r="1.100"/></g>'),
    armadura_aco: peito("#4a5665", "#8fa0b3", "#c94a34", '<path d="M16 10l6 4-6 8-6-8z" fill="#c94a34"/><path d="M16 10v12l-6-8z" fill="#ee7a60"/><path d="M2 9l6-5 2 4-5 7zM30 9l-6-5-2 4 5 7z" fill="#d3dce6"/>'),
    traje_calor: svg('<path d="M9 13L3 18l3 7 3-1v6h14v-6l3 1 3-7-6-5z" fill="#d8652c"/><path d="M9 13L3 18l3 7 3-1v6h4V13z" fill="#f08a4c"/><path d="M8 9c0-5 3-8 8-8s8 3 8 8v3c0 3-3 4-8 4s-8-1-8-4z" fill="#d8652c"/><rect x="10" y="6" width="12" height="6.500" rx="3" fill="#23303c"/><path d="M12 8h5" stroke="#8fd8ff" stroke-width="1.800" stroke-linecap="round"/><path d="M16 18.500c2.800 2.800 3 5 1.700 7.500h-3.400c-1.300-2.500-1.100-4.700 1.700-7.500z" fill="#ffd24a"/>'),
    bau: svg('<path d="M3 13c0-5 3-8 6-8h14c3 0 6 3 6 8z" fill="#b5824c"/><path d="M5 11c0-3 2-4.500 4-4.500h14" stroke="#dfb27c" stroke-width="1.500" fill="none"/><rect x="3" y="13" width="26" height="14" rx="1" fill="#94663a"/><path d="M3 18h26M3 22.500h26" stroke="#6e4a28" stroke-width="1.200"/><path d="M8 5.500V27M24 5.500V27" stroke="#5d6269" stroke-width="2.600"/><rect x="13" y="11" width="6" height="7" rx="1" fill="#e0b84a"/><circle cx="16" cy="14" r="1.200" fill="#5a3a10"/><path d="M16 14v2.500" stroke="#5a3a10" stroke-width="1.200"/>')
  });
}

/* ---------- guia "Próximos passos" (aba Tarefas) ---------- */
const AJ = { est: null, ic: "", t: 0, html: "" };
const ajTem = (g, ...ids) => ids.some((id) => AJ.est.f.has(id) || g.player.inv.count(id) > 0);
/** A mesa existe no mundo? Senão, vale ter fabricado algo que só sai dela. */
const ajMesa = (g, id, ...prova) => AJ.est.f.has(id) || !!g.ms?.tem?.(id) || prova.some((x) => AJ.est.f.has(x));
/* [id, ícone, título, como fazer, já fez?] na ordem do jogo */
const AJ_PASSOS = [
  ["ferramentas", "machado", "Faça machado e picareta de pedra", "Junte madeira, pedra e fibra. Aba Fabricar.", (g) => ajTem(g, "machado", "machado_ferro") && ajTem(g, "picareta", "picareta_bronze", "picareta_ferro", "picareta_aco", "picareta_titanio")],
  ["muda", "muda_tropical", "Plante uma muda de árvore", "6 batidas derrubam uma árvore: ela solta 2 mudas e não volta sozinha. Mais uma batida tira o toco. Com a muda na mão, E no chão planta. Cresce em 24 min.", (g) => AJ.est.f.has("plantou_muda")],
  ["bancada", "mesa:bancada", "Construa a bancada", "10 madeiras, 5 pedras e 5 fibras. Aba Construir.", (g) => ajMesa(g, "bancada", "bau")],
  ["roca", "semente_cenoura", "Faça sua roça", "Semente vem de arbusto, folhagem e da banca da vila. Na mão, E no chão planta (segurar planta em fila). Pé verde: E duas vezes arranca e devolve a semente. Batata e mandioca pedem fogueira.", (g) => AJ.est.f.has("colheu_roca")],
  ["flecheiro", "zarabatana", "Tenha uma zarabatana ou um arco", "Saem na mesa do flecheiro: 15 madeiras, 6 cordas e 5 ossos.", (g) => ajTem(g, "zarabatana", "arco", "besta")],
  ["sono", "dardo_sono", "Faça munição de sono", "Colha cipó-do-sono na mata fechada e leve ao flecheiro.", (g) => ajTem(g, "dardo_sono", "flecha_sono", "cartucho_sono")],
  ["domar", "cipo_sono", "Dome uma capivara", "Atire até ela dormir, depois dê capim. Qualquer bicho vale.", () => AJ.est.d > 0],
  ["sela", "sela", "Faça uma sela", "Na selaria. De couro: cavalo e anta. Leve: pônei, cervo e ema. De carga: búfalo. Reforçada: onça e jacaré.", (g) => ajTem(g, "sela", "sela_leve", "sela_carga", "sela_reforcada", "arreio_agua")],
  ["montar", "sela_leve", "Monte no seu bicho", "Domado e com a sela certa. Boto e peixe-boi usam arreio de água.", (g) => !!(g.mec?.mount && !g.mec.mount.bravo && !g.mec.mount.rodeo)],
  ["forno", "tijolo", "Asse tijolos no forno de argila", "Barro vem da beira do rio.", (g) => ajTem(g, "tijolo")],
  ["cobre", "minerio_cobre", "Ache cobre e estanho", "Rochas com veios na serra. Leve a picareta. Minério e pedra voltam no mesmo lugar em 24 min (um dia de jogo).", (g) => ajTem(g, "lingote_bronze") || ajTem(g, "minerio_cobre") && ajTem(g, "minerio_estanho")],
  ["bronze", "lingote_bronze", "Derreta bronze na forja", "3 de cobre e 1 de estanho, com carvão ou madeira.", (g) => ajTem(g, "lingote_bronze")],
  ["pic_bronze", "picareta_bronze", "Faça a picareta de bronze", "Sai na bigorna. Só ela quebra ferro.", (g) => ajTem(g, "picareta_bronze", "picareta_ferro", "picareta_aco", "picareta_titanio")],
  ["ferro", "lingote_ferro", "Derreta ferro", "Quanto mais longe da praia, mais ferro.", (g) => ajTem(g, "lingote_ferro")],
  ["armadura", "armadura_ferro", "Vista uma armadura de metal", "Mesa de armadura: bronze, ferro ou aço.", (g) => ajTem(g, "armadura_bronze", "armadura_ferro", "armadura_aco")],
  ["aco", "lingote_aco", "Faça aço no forno alto", "60 tijolos e 15 lingotes de ferro para construir.", (g) => ajTem(g, "lingote_aco")],
  ["espingarda", "espingarda", "Faça a espingarda", "Mesa de armas de fogo. Pólvora sai no pilão do pajé.", (g) => ajTem(g, "espingarda")],
  ["traje", "traje_calor", "Faça o traje contra calor", "O titânio fica no vulcão. Oficina avançada.", (g) => ajTem(g, "traje_calor")]
];
const ajIc = (k) => k.startsWith("mesa:") && typeof MS_SVG !== "undefined" ? svg(MS_SVG[k.slice(5)]) : ICON[k] ?? ICON.madeira;
function ajPassos(g) {
  const E = AJ.est;
  let mudou = null;
  for (const p of AJ_PASSOS) if (!E.ok.has(p[0]) && p[4](g)) {
    E.ok.add(p[0]);
    mudou = p;
  }
  return mudou;
}
function ajHtml() {
  const E = AJ.est, falta = AJ_PASSOS.filter((p) => !E.ok.has(p[0])), n = AJ_PASSOS.length - falta.length;
  const li = (p, c) => `<div class="aj-p ${c}">${ajIc(p[1])}<div><b>${esc(p[2])}</b>${c === "ok" ? "" : `<small>${esc(p[3])}</small>`}</div></div>`;
  return `<h3>Próximos passos <small>${n} de ${AJ_PASSOS.length}</small></h3><div class="prog"><i style="width:${n / AJ_PASSOS.length * 100}%"></i></div>` + (falta.length ? falta.slice(0, 3).map((p, i) => li(p, i ? "dep" : "ja")).join("") : `<p class="note">Você fez todos os passos do guia. A ilha é sua!</p>`) + (n ? `<details ${AJ.aberto ? "open" : ""}><summary>Já feitos (${n})</summary>${AJ_PASSOS.filter((p) => E.ok.has(p[0])).map((p) => li(p, "ok")).join("")}</details>` : "");
}
RAMOS.on("init", (g) => {
  const d = g.ramosSave?.ajudante ?? {}, l = (x) => Array.isArray(x) ? x : [];
  AJ.est = { ok: new Set(l(d.ok)), f: new Set(l(d.f)), d: Math.max(Number(d.d) || 0, g.world.animals.reduce((n, a) => n + (a.pet ? 1 : 0), 0)) };
  AJ.t = 1.5;
  AJ.quieto = true; // save antigo: marca o que já foi feito sem encher a tela de avisos
});
RAMOS.on("salva", (o) => {
  if (AJ.est) o.ajudante = { ok: [...AJ.est.ok], f: [...AJ.est.f], d: AJ.est.d };
});
RAMOS.on("fabricou", (id) => AJ.est?.f.add(id));
RAMOS.on("plantou", () => AJ.est?.f.add("plantou_muda"));
RAMOS.on("colheu", () => AJ.est?.f.add("colheu_roca"));
RAMOS.on("domou", () => AJ.est && AJ.est.d++);
RAMOS.on("tick", (dt, g) => {
  if ((AJ.t -= dt) > 0 || !AJ.est) return;
  AJ.t = 1;
  const p = ajPassos(g);
  if (p && !AJ.quieto) {
    const prox = AJ_PASSOS.find((x) => !AJ.est.ok.has(x[0]));
    g.hud.toast(prox ? `Passo do guia feito! Próximo: ${prox[2].toLowerCase()} (J).` : "Você completou o guia!", "g");
  }
  AJ.quieto = false;
});
{
  const render = Panel.prototype.render;
  Panel.prototype.render = function() {
    const antes = this.lastHtml;
    render.call(this);
    if (!this.open || this.tab !== "quests" || !AJ.est) return;
    let d = this.body.querySelector(".aj-passos");
    const h = ajHtml();
    if (d && antes === this.lastHtml && h === AJ.html) return;
    if (!d) {
      d = el("div", "aj-passos");
      this.body.prepend(d);
      d.addEventListener("toggle", (e) => AJ.aberto = e.target.open, true);
    }
    d.innerHTML = AJ.html = h;
  };
}

/* ---------- textos de ajuda ---------- */
{
  const novas = [["Botão direito", "mirar, defender, especial do bicho"], ["T", "trocar munição"], ["E", "abrir mesas e baús, montar e descer"], ["Shift", "agachar; com boto e peixe-boi, mergulhar"], ["E com muda ou semente", "plantar no chão"]];
  const poe = (m) => m.root.querySelector(".keys")?.insertAdjacentHTML("beforeend", novas.map(([k, t]) => `<div><kbd>${k}</kbd>${t}</div>`).join(""));
  const main = Menus.prototype.main, pause = Menus.prototype.pause;
  const toque = (m) => {
    if (!mfTouch()) return;
    const h = (ic, b, t) => `<div><i>${ic}</i><span><b>${b}</b> ${t}</span></div>`;
    m.root.querySelector(".mf-hints")?.insertAdjacentHTML("beforeend", h(AJ_TOQUE.municao, "Munição:", "troca entre normal e de sono") + h(AJ_TOQUE.patada, "Montado:", "o dourado ataca, o de cima é o golpe especial") + h(MF_ICON.interact, "Mesas:", "chegue perto e toque na mão"));
  };
  Menus.prototype.main = function(...a) {
    const r = main.apply(this, a);
    poe(this);
    toque(this);
    return r;
  };
  Menus.prototype.pause = function(...a) {
    const r = pause.apply(this, a);
    poe(this);
    toque(this);
    this.root.querySelector(".keys")?.insertAdjacentHTML("beforebegin", ajPausa());
    return r;
  };
}
function ajPausa() {
  const p = AJ.est && AJ_PASSOS.find((x) => !AJ.est.ok.has(x[0]));
  return p ? `<div class="aj-passos aj-pausa"><div class="aj-p ja">${ajIc(p[1])}<div><b>Próximo passo: ${esc(p[2])}</b><small>${esc(p[3])}</small></div></div></div>` : "";
}

/* ---------- celular: botões que só aparecem quando servem ---------- */
const AJ_TOQUE = {
  municao: MF_SVG('<path d="M4 9h12l-3-3.500M20 15H8l3 3.500"/>'),
mergulho: MF_SVG('<path d="M12 3v9M8 8.500l4 4 4-4"/><path d="M3 16c2-1.600 4-1.600 6 0s4 1.600 6 0 4-1.600 6 0M3 20.500c2-1.600 4-1.600 6 0s4 1.600 6 0 4-1.600 6 0"/>'),
  estrela: MF_SVG('<path d="M12 3l2.600 6 6.400.500-4.900 4.200 1.500 6.300L12 16.600 6.400 20l1.500-6.300L3 9.500 9.400 9z"/>'),
  /* golpes das montarias (tipo do evento anim) */
  patada: MF_SVG('<path d="M6 4c-1 6 0 11 2 16M12 3.500c-.6 6 0 11.500 1 17M18 4c0 6-.6 11-2 16"/>'),
  mordida: MF_SVG('<path d="M3 5c5 3 13 3 18 0M3 19c5-3 13-3 18 0M6.500 6.500L8 11l2-3.800M14 7.200l2 3.800 1.500-4.500M6.500 17.500L8 13l2 3.800M14 16.800l2-3.800 1.500 4.500"/>'),
  chifrada: MF_SVG('<path d="M8 13C2.500 13 2 7 4 3c.8 3.500 2.500 5 5 5.500h6C17.500 8 19.200 6.500 20 3c2 4 1.500 10-4 10"/><path d="M8 11.500v4.500l4 5 4-5v-4.500"/>'),
  coice: MF_SVG('<path d="M7 20C3 12 5 4 12 4s9 8 5 16h-3.500c3.500-7 2-12-1.500-12s-5 5-1.500 12z"/>'),
  bicada: MF_SVG('<path d="M3 9c4-5 10-5 12-1l6 3.500-7 1.500c-2 4-7 5-11 3"/><circle cx="10.500" cy="9" r=".9" fill="currentColor"/>'),
  investida: MF_SVG('<path d="M10 5l7 7-7 7M16 5l5 7-5 7"/><path d="M3 8h6M2 12h9M3 16h6"/>'),
  rugido: MF_SVG('<path d="M3 9v6h4l5 4V5L7 9z"/><path d="M15.500 9c1.500 1.800 1.500 4.200 0 6M18.500 6c3 3.600 3 8.400 0 12"/>'),
  rabada: MF_SVG('<path d="M4 20c9 1 15-3 14-9-.8-4.500-7-4-6.500 0 .3 2.200 3 2 3 .3"/><path d="M4 11c0-4 2-6.500 5-8M9 3H5.500M9 3v3.500"/>')
};
/* armas que aceitam mais de uma munição (o ramo mesas manda; a lista daqui é reserva) */
const AJ_MUN = { arco: ["flecha", "flecha_sono"], besta: ["flecha", "flecha_sono"], zarabatana: ["dardo", "dardo_sono"], espingarda: ["cartucho", "cartucho_sono"] };
const ajMun = (w) => (typeof msOpcoes === "function" ? msOpcoes(w) : AJ_MUN[w] ?? []).length > 1;
{
  /* janela modal do núcleo: marca a página para o CSS esconder os controles, com ou sem toque */
  const abre = RAMOS.abre, fecha = RAMOS.fecha, H = document.documentElement;
  RAMOS.abre = function(g, e, f) {
    abre.call(this, g, e, f);
    e.classList.add("aj-janela");
    H.classList.add("aj-modal");
    if (MB_TOUCH) mbReleaseAll();
  };
  RAMOS.fecha = function() {
    fecha.call(this);
    if (!this.janela) H.classList.remove("aj-modal");
  };
}
if (MB_TOUCH) {
  MB_ACT.municao = { k: "KeyT" };
  MB_ACT.mergulho = { k: "ControlLeft" };
  MB_ACT.dismount.k = "KeyE"; // Ctrl mergulha com boto e peixe-boi
  const EST = { raiz: null, mun: null, mont: null, agua: null };
  const troca = (b, ic, nome) => {
    if (!b) return;
    b.querySelector(".ic").innerHTML = ic;
    b.setAttribute("aria-label", nome);
  };
  /** Liga os botões do contexto; só mexe no DOM quando algo muda. */
  const contexto = (g) => {
    const r = MB.root;
    if (!r?.isConnected) return;
    if (EST.raiz !== r) {
      Object.assign(EST, { raiz: r, mun: null, mont: null, agua: null });
      const botao = (act, nome, lbl) => {
        if (!r.querySelector(`[data-act="${act}"]`)) (r.querySelector(".tb-ctx") ?? r).insertAdjacentHTML("beforeend", `<button class="tb ctx" type="button" data-act="${act}" aria-label="${nome}"><span class="ic">${AJ_TOQUE[act]}</span><span class="lbl">${lbl}</span></button>`);
      };
      botao("municao", "Trocar munição", "Munição");
      botao("mergulho", "Mergulhar", "Mergulho");
      mbScan();
    }
    const livre = !g.uiOpen && !g.dead && !g.ghost && !g.build?.ghost, m = g.mec?.mount;
    const mont = m && !m.bravo && !m.rodeo ? m.a.sp.id : "", agua = !!mont && !!m.T.agua && livre, mun = livre && !m && !g.ms?.chip && ajMun(g.player.heldItem); // o ramo mesas já põe um botão com a munição e a quantidade
    if (mun !== EST.mun) r.querySelector('[data-act="municao"]').classList.toggle("show", EST.mun = mun);
    if (agua !== EST.agua) {
      r.querySelector('[data-act="mergulho"]').classList.toggle("show", EST.agua = agua);
      r.classList.toggle("aj-agua", agua);
    }
    if (mont !== EST.mont) {
      EST.mont = mont;
      r.classList.toggle("aj-mont", !!mont);
      const G1 = mont && m.T.golpe, G2 = mont && m.T.esp;
      troca(r.querySelector('[data-act="attack"]'), mont ? AJ_TOQUE[G1?.[0]] ?? AJ_TOQUE.patada : MF_ICON.attack, G1?.[1] ?? "Atacar");
      troca(r.querySelector('[data-act="aim"]'), mont ? AJ_TOQUE[G2?.[0]] ?? AJ_TOQUE.estrela : MF_ICON.aim, G2?.[1] ?? "Defender");
      // agachar travado ligado viraria mergulho sem fim
      const c = r.querySelector('[data-act="crouch"].latched');
      if (mont && c) {
        c.classList.remove("latched", "active");
        mbUp("ControlLeft");
      }
    }
  };
  let t = 0;
  RAMOS.on("tick", (dt, g) => {
    if ((t -= dt) > 0) return;
    t = 0.1;
    contexto(g);
  });
}
/* ==== fim [ajudante] ==== */
