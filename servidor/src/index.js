// Servidor das salas do MineARK: só repassa mensagens entre o anfitrião (dono do mundo) e os convidados.
//
//   wss://<endereço>/sala/<CODIGO>?papel=anfitriao&chave=<segredo>&nome=<nome>
//   wss://<endereço>/sala/<CODIGO>?papel=convidado&nome=<nome>
//
// O primeiro anfitrião registra a chave da sala; depois só quem tem a mesma chave abre essa sala de novo.
// Convidado fala só com o anfitrião. Anfitrião fala com todos, ou com um só usando { para: id }.
import { DurableObject } from "cloudflare:workers";

const MAX_JOGADORES = 4;
const MAX_MSG = 256 * 1024; // caracteres; o estado inicial do mundo é a maior mensagem
const MAX_POR_SEG = 60;
const ORIGENS = [/^https:\/\/gustas1101\.github\.io$/i, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
const CODIGO = /^[A-Z0-9-]{4,16}$/;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/") return new Response("Servidor das salas do MineARK: no ar.");
    const m = url.pathname.match(/^\/sala\/([^/]+)$/), codigo = m?.[1].toUpperCase();
    if (!codigo || !CODIGO.test(codigo)) return new Response("Sala inválida", { status: 404 });
    if (req.headers.get("Upgrade")?.toLowerCase() !== "websocket") return new Response("Use WebSocket", { status: 426 });
    if (!ORIGENS.some((o) => o.test(req.headers.get("Origin") ?? ""))) return new Response("Origem não permitida", { status: 403 });
    return env.SALA.get(env.SALA.idFromName(codigo)).fetch(req);
  }
};

const resumo = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");

export class Sala extends DurableObject {
  taxa = new WeakMap();

  // Recusa depois de aceitar o socket, para o jogo conseguir ler o motivo.
  recusa(motivo) {
    const [a, b] = Object.values(new WebSocketPair());
    b.accept();
    b.send(JSON.stringify({ t: "erro", motivo }));
    b.close(4000, motivo);
    return new Response(null, { status: 101, webSocket: a });
  }

  ativos() {
    return this.ctx.getWebSockets().filter((w) => w.readyState === 1 && w.deserializeAttachment());
  }

  async fetch(req) {
    const q = new URL(req.url).searchParams, anfitriao = q.get("papel") === "anfitriao";
    const nome = (q.get("nome") ?? "").replace(/[\u0000-\u001f<>&"]/g, "").trim().slice(0, 20) || "Viajante";
    if (anfitriao) {
      const chave = q.get("chave") ?? "";
      if (chave.length < 16 || chave.length > 128) return this.recusa("chave_invalida");
      const r = await resumo(chave), dono = await this.ctx.storage.get("dono");
      if (dono && dono !== r) return this.recusa("codigo_em_uso");
      if (!dono) await this.ctx.storage.put("dono", r);
    }
    const gente = this.ativos(), atual = gente.find((w) => w.deserializeAttachment().anfitriao);
    if (anfitriao && atual) {
      // o mesmo dono reconectou (caiu a internet, recarregou a página): a conexão velha sai sem fechar a sala
      atual.serializeAttachment(null);
      atual.close(4001, "reconectou");
    }
    if (!anfitriao && !atual) return this.recusa("sala_fechada");
    if (!anfitriao && gente.length >= MAX_JOGADORES) return this.recusa("sala_cheia");

    const [cliente, ws] = Object.values(new WebSocketPair());
    const eu = { id: anfitriao ? "anfitriao" : crypto.randomUUID().slice(0, 8), nome, anfitriao };
    this.ctx.acceptWebSocket(ws);
    ws.serializeAttachment(eu);
    const outros = this.ativos().filter((w) => w !== ws);
    ws.send(JSON.stringify({ t: "bemvindo", eu, jogadores: outros.map((w) => w.deserializeAttachment()) }));
    this.manda(outros, JSON.stringify({ t: "entrou", jogador: eu }));
    return new Response(null, { status: 101, webSocket: cliente });
  }

  manda(lista, txt) {
    for (const w of lista) try {
      w.send(txt);
    } catch {
    }
  }

  webSocketMessage(ws, msg) {
    const eu = ws.deserializeAttachment();
    if (!eu) return;
    if (typeof msg !== "string" || msg.length > MAX_MSG) return ws.close(4002, "mensagem_invalida");
    const agora = Date.now(), tx = this.taxa.get(ws) ?? { t: agora, n: 0 };
    if (agora - tx.t >= 1000) tx.t = agora, tx.n = 0;
    tx.n++;
    this.taxa.set(ws, tx);
    if (tx.n > MAX_POR_SEG) return;
    let d;
    try {
      d = JSON.parse(msg);
    } catch {
      return;
    }
    if (!d || typeof d !== "object" || !("d" in d)) return;
    const txt = JSON.stringify({ t: "msg", de: eu.id, d: d.d });
    this.manda(this.ativos().filter((w) => {
      const o = w.deserializeAttachment();
      return w !== ws && (eu.anfitriao ? !d.para || d.para === o.id : o.anfitriao);
    }), txt);
  }

  sai(ws) {
    const eu = ws.deserializeAttachment();
    if (!eu) return;
    ws.serializeAttachment(null);
    const resto = this.ativos().filter((w) => w !== ws);
    if (eu.anfitriao) {
      this.manda(resto, JSON.stringify({ t: "fechou" }));
      for (const w of resto) {
        w.serializeAttachment(null);
        w.close(4003, "sala_fechada");
      }
    } else this.manda(resto, JSON.stringify({ t: "saiu", id: eu.id }));
  }

  webSocketClose(ws) {
    this.sai(ws);
    try {
      ws.close(1000); // completa o encerramento do nosso lado
    } catch {
    }
  }

  webSocketError(ws) {
    this.sai(ws);
  }
}
