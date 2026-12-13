/* G Watch Radar — Edição 01 */
(function () {
  "use strict";

  const EUR = new Intl.NumberFormat("pt-PT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  });
  const NUM = new Intl.NumberFormat("pt-PT", { maximumFractionDigits: 0 });
  const NUM1 = new Intl.NumberFormat("pt-PT", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  const INK = "#111111";
  const GOLD = "#111111";
  const NAVY = "#111111";
  const MUTED = "#6B6B6B";
  const PAPER2 = "#F3F1EC";
  const UP = "#8C2F1B";
  const DOWN = "#2F4F3E";

  function money(n) {
    return n == null ? "—" : EUR.format(n);
  }
  function pct(n) {
    if (n == null) return "—";
    const sign = n > 0 ? "+" : "";
    return sign + NUM1.format(n) + " %";
  }
  function signalClass(s) {
    if (s === "abaixo do retalho") return "abaixo";
    if (s === "prémio") return "premio";
    return "perto";
  }
  function shortSeller(name) {
    return (name || "").replace(/\s*\/\s*.+$/, "").trim();
  }
  function offerIsSearch(o) {
    if (!o) return true;
    if (o.kind === "search") return true;
    if (o.kind === "listing") return false;
    const u = (o.url || "").toLowerCase();
    const t = ((o.condition || "") + " " + (o.note || "")).toLowerCase();
    if (/pesquisa/i.test(t) || /pesquisa/i.test(o.seller || "")) return true;
    if (/chrono24/i.test(o.seller) && /search|dosearch|query=/.test(u)) return true;
    if (/\/search|\/pesquisa|[?&]q=|[?&]query=|dosearch=/.test(u)) return true;
    if (/watchfinder\./.test(u) && !/\/\d+\/?$/.test(u.split("?")[0])) return true;
    return false;
  }
  function isSearch(o) { return offerIsSearch(o); }
  function isPricedListing(o) {
    return o && o.price_eur != null && o.url && !offerIsSearch(o);
  }
  const NON_EU = { GB: 1, UK: 1, US: 1, CH: 1, JP: 1, HK: 1, SG: 1, AE: 1 };
  function landedEur(price) {
    if (price == null) return null;
    return Math.round(1.23 * (price + 150.80) * 100) / 100;
  }
  function isImportOffer(o) {
    return !!(o && (o.import_flag || NON_EU[(o.country || "").toUpperCase()]));
  }
  function compareEur(o) {
    if (!o || o.price_eur == null) return null;
    return isImportOffer(o) ? landedEur(o.price_eur) : o.price_eur;
  }
  function gapPct(compare, base) {
    if (compare == null || base == null || base === 0) return null;
    return Math.round((1000 * (compare - base)) / base) / 10;
  }
  function braceletOk(o, w) {
    if (!w || (w.brand || "") !== "Rolex") return true;
    return o.bracelet_match !== "mismatch";
  }
  function offerIsListingPage(o) {
    return !!(o && o.kind === "listing" && o.url && !offerIsSearch(o));
  }
  function offerLooksLikeSearch(o) {
    if (!o) return true;
    if (o.kind === "listing") return false;
    return offerIsSearch(o);
  }
  function offerExcludedFromBest(o) {
    if (!o) return true;
    if ((o.status || "").toLowerCase() === "gone") return true;
    if (o.exclude_from_best_offer) return true;
    if (o.shipping_unavailable) return true;
    if (o.suspicious) return true;
    if (o.availability_unconfirmed) return true;
    if (o.dial_match === "mismatch" || o.dial_match === "unknown") return true;
    return false;
  }
  function offerCountry(o) {
    return (o && (o.country_label || o.country)) || "";
  }
  function offerSellerLine(o) {
    const bits = [];
    if (o.source === "Chrono24") {
      if (o.seller_type === "private") bits.push("Chrono24 · particular");
      else bits.push("Chrono24 · " + (o.seller || "dealer"));
    } else {
      bits.push(shortSeller(o.seller));
    }
    return bits.join("");
  }
  function offerFlagTags(o, w) {
    const tags = [];
    if (o.bracelet_match === "mismatch") tags.push(`<span class="tag-flag mismatch">pulseira diferente</span>`);
    else if (o.bracelet_match === "unknown" && w && w.bracelet) tags.push(`<span class="tag-flag">pulseira por confirmar</span>`);
    else if (o.bracelet && o.source !== "Chrono24") tags.push(`<span class="tag-flag">${escapeHtml(o.bracelet)}</span>`);
    if (o.dial_match === "mismatch") tags.push(`<span class="tag-flag mismatch">${escapeHtml(o.dial_note || "mostrador diferente")}</span>`);
    else if (o.dial_match === "unknown") tags.push(`<span class="tag-flag">${escapeHtml(o.dial_note || "mostrador por confirmar")}</span>`);
    if (o.shipping_unavailable) tags.push(`<span class="tag-flag mismatch">envio indisponível para Portugal</span>`);
    if (o.suspicious) tags.push(`<span class="tag-flag mismatch">preço suspeito</span>`);
    if (o.availability_unconfirmed) tags.push(`<span class="tag-flag">disponibilidade por confirmar</span>`);
    if ((o.status || "").toLowerCase() === "gone") tags.push(`<span class="tag-flag">provavelmente vendido</span>`);
    if (o.year_note) tags.push(`<span class="tag-flag">${escapeHtml(o.year_note)}</span>`);
    return tags.join("");
  }
  function marketValidation(w) {
    return (w && w.market_validation) || null;
  }
  function marketIsValidated(w) {
    const v = marketValidation(w);
    return !!(v && v.status === "validado");
  }
  function marketStatusHTML(w, compact) {
    const v = marketValidation(w);
    if (!v || w.market_eur == null) return "";
    if (v.status === "validado") {
      const list = v.confirming || [];
      const n = v.confirmed_by != null ? v.confirmed_by : list.length;
      const links = list.map((c) =>
        `<a href="${c.url}" target="_blank" rel="noopener noreferrer">${escapeHtml(shortSeller(c.seller))}</a>`
      ).join(", ");
      const label = n === 1 ? "Confirmado por 1 anúncio" : "Confirmado por " + NUM.format(n) + " anúncios";
      if (compact) return `<span class="market-val-tag ok">confirmado</span>`;
      return `<span class="market-val-tag ok">${label}${links ? ": " + links : ""}</span>`;
    }
    if (v.status === "não validado") {
      const tag = compact
        ? `<span class="market-val-tag no">não confirmado</span>`
        : `<span class="market-val-tag no">Mercado não confirmado por anúncios</span>`;
      const cheap = v.cheapest_listing;
      const ref = (!compact && cheap && cheap.url && cheap.price_eur != null)
        ? `<span class="market-cheap">Anúncio mais barato: <a href="${cheap.url}" target="_blank" rel="noopener noreferrer">${money(cheap.price_eur)} · ${escapeHtml(shortSeller(cheap.seller))}</a></span>`
        : "";
      return tag + ref;
    }
    return "";
  }
  function offerBadgesHTML(o, w) {
    const cmp = compareEur(o);
    if (cmp == null) return "";
    const bits = [];
    const gR = gapPct(cmp, w && w.retail_pt_eur);
    const gM = gapPct(cmp, w && w.market_eur);
    if (gR != null) {
      const above = gR > 0;
      bits.push(`<span class="gap-pill ${above ? "up" : "down"}">${above ? "Acima do retalho" : "Abaixo do retalho"} ${pct(gR)}</span>`);
    }
    if (gM != null && marketIsValidated(w)) {
      const above = gM > 0;
      bits.push(`<span class="gap-pill ${above ? "up" : "down"}">${above ? "Acima do mercado" : "Abaixo do mercado"} ${pct(gM)}</span>`);
    }
    return bits.length ? `<div class="chip-row gap-row">${bits.join("")}</div>` : "";
  }
  function landedLineHTML(o) {
    if (!isImportOffer(o) || o.price_eur == null) return "";
    const formula = ((typeof DEALS !== "undefined" && DEALS && DEALS.thresholds) || {}).landed_formula || "1,23 × (preço + 150,80 €)";
    return `<p class="landed-line">custo final c/ IVA e portes ≈ <strong>${money(compareEur(o))}</strong>
      <span class="info-icon" tabindex="0" title="${formula.replace(/"/g, "&quot;")}">ⓘ</span></p>`;
  }
  function promoLineHTML(o) {
    if (!o || !o.promo_code || o.list_price_eur == null) return "";
    const until = o.promo_until ? " até " + formatSeenShort(o.promo_until) : "";
    return `<p class="offer-meta promo-line">preço HORANDO com código ${escapeHtml(o.promo_code)}${until} · preço sem código ${money(o.list_price_eur)}</p>`;
  }
  function pricedOfferCount(w) {
    return (w.offers || []).filter((o) => isPricedListing(o) && (o.status || "").toLowerCase() !== "gone").length;
  }
  function bestDirectOffer(w) {
    const priced = (w.offers || []).filter(isPricedListing);
    const dealers = priced.filter((o) => o.type !== "AD" && braceletOk(o, w) && !offerExcludedFromBest(o));
    const pool = dealers.length ? dealers.slice() : [];
    pool.sort((a, b) => compareEur(a) - compareEur(b));
    return pool[0] || null;
  }
  function bestOfferHTML(w) {
    const o = bestDirectOffer(w);
    if (!o) return "";
    const who = shortSeller(o.seller) + (o.country ? " · " + o.country : "") + (o.seen ? " · " + formatSeenShort(o.seen) : "");
    const fx = o.price_text && !/^€|^[0-9].*€/.test(o.price_text) ? ` <span class="src">${escapeHtml(o.price_text)}</span>` : "";
    return `<div class="pdp-offer">
      <span class="price-label">Melhor oferta</span>
      <a class="best-link" href="${o.url}" target="_blank" rel="noopener noreferrer" data-stop="1">${money(o.price_eur)}</a>${fx}
      ${sourceHTML({ label: who, url: o.url })}
      ${promoLineHTML(o)}
      ${landedLineHTML(o)}
      ${offerBadgesHTML(o, w)}
      <a class="pdp-cta" href="${o.url}" target="_blank" rel="noopener noreferrer" data-stop="1">Ver anúncio ↗ ${escapeHtml(shortSeller(o.seller))}</a>
    </div>`;
  }

  function familyName(model) {
    const m = (model || "").toLowerCase();
    const keys = [
      "submariner", "daytona", "cosmograph", "explorer", "yacht-master", "yacht master",
      "air-king", "air king", "milgauss", "datejust", "day-date", "oyster perpetual",
      "speedmaster", "dark side of the moon", "santos", "tank", "ballon bleu",
      "luminor", "gmt-master"
    ];
    return keys.filter((k) => m.indexOf(k) !== -1);
  }
  function xQueries() {
    return (SOCIAL && SOCIAL.x && SOCIAL.x.queries) || [];
  }
  function buzzFor(w) {
    const out = { magazine_30d: 0, magazine_90d: 0, headlines: [], x_7d: null, x_query: null, x_note: null, family: false };
    const mb = ((TRENDS && TRENDS.model_buzz) || []).find((m) => m.ref === w.ref);
    if (mb) {
      out.magazine_30d = mb.magazine_30d || 0;
      out.magazine_90d = mb.magazine_90d || 0;
      out.headlines = mb.headlines || [];
    }
    const fams = familyName(w.model);
    let best = null;
    xQueries().forEach((q) => {
      if (q.noisy || q.use_for_model === false) return;
      const refs = q.map_refs || [];
      const families = (q.map_families || []).map((f) => f.toLowerCase());
      let hit = refs.indexOf(w.ref) !== -1;
      let family = false;
      if (!hit && families.length && fams.length) {
        hit = families.some((f) => fams.some((fm) => fm === f || fm.indexOf(f) !== -1 || f.indexOf(fm) !== -1));
        family = hit;
      }
      if (!hit || q.total == null) return;
      if (!best || (family === best.family && q.total > best.total) || (best.family && !family)) {
        best = { total: q.total, query: q.query, note: q.note || null, family: family };
      }
    });
    if (best) {
      out.x_7d = best.total;
      out.x_query = best.query;
      out.x_note = best.note;
      out.family = best.family;
    }
    return out;
  }
  function priceMoveFor(ref) {
    return (TRENDS && TRENDS.price_move && TRENDS.price_move[ref]) || null;
  }
  function dealsFor(ref) {
    return ((DEALS && DEALS.deals) || []).filter((d) => d.ref === ref);
  }
  function comboFlag(w) {
    const buzz = buzzFor(w);
    const mv = priceMoveFor(w.ref);
    const hasBuzz = (buzz.magazine_30d || 0) > 0 || (buzz.x_7d != null && !buzz.family && buzz.x_7d > 0);
    // family-level X alone is not enough for a card flag (too broad)
    const priceUp = mv && mv.direction === "up";
    const priceDown = mv && mv.direction === "down";
    if (hasBuzz && priceUp) return { kind: "up-up", label: "buzz ↑ e preço ↑" };
    if (hasBuzz && priceDown) return { kind: "up-down", label: "buzz ↑ e preço ↓" };
    return null;
  }
  function cardFlagsHTML(w) {
    const bits = [];
    const deals = dealsFor(w.ref);
    if (deals.length) bits.push(`<span class="chip deal">Oportunidade</span>`);
    const buzz = buzzFor(w);
    if (buzz.magazine_30d) {
      bits.push(`<span class="chip buzz">Revistas ${buzz.magazine_30d} · 30d*</span>`);
    }
    if (buzz.x_7d != null && !buzz.family) {
      bits.push(`<span class="chip buzz">X ${NUM.format(buzz.x_7d)} · 7d</span>`);
    }
    const combo = comboFlag(w);
    if (combo) bits.push(`<span class="chip combo">${escapeHtml(combo.label)}</span>`);
    if (!bits.length) return "";
    return `<div class="chip-row card-buzz-row">${bits.join("")}</div>`;
  }
  function drawerBuzzHTML(w) {
    const buzz = buzzFor(w);
    const mv = priceMoveFor(w.ref);
    const deals = dealsFor(w.ref);
    const parts = [];
    if (deals.length) {
      parts.push(deals.map((d) => {
        const gap = d.gap_vs_market_pct != null ? pct(d.gap_vs_market_pct) + " vs mercado" : "";
        const why = d.reason === "retail_allocated" ? "perto do PVP PT num modelo a prémio" : "abaixo da estimativa WatchCharts";
        const srcM = d.market_source ? sourceHTML(d.market_source) : "";
        return `<p class="drawer-row"><span class="chip deal">Oportunidade</span> ${money(d.listing_eur != null ? d.listing_eur : d.compare_eur)}${d.import_flag && d.compare_eur != null ? ` <span class="src">custo final c/ IVA e portes ≈ ${money(d.compare_eur)}</span>` : ""} <span class="src">${escapeHtml(shortSeller(d.seller))}${d.seen ? " · " + formatSeenShort(d.seen) : ""}</span> <span class="gap-pill down">${escapeHtml(gap)}</span> <span class="info-icon" tabindex="0" title="${escapeHtml(why + (d.caveat ? ". " + d.caveat : ""))}">ⓘ</span> ${srcM}</p>`;
      }).join(""));
    }
    if (buzz.magazine_30d || buzz.x_7d != null) {
      const bits = [];
      if (buzz.magazine_30d) bits.push(`Revistas ${buzz.magazine_30d} · 30d`);
      if (buzz.x_7d != null) bits.push(`X ${NUM.format(buzz.x_7d)} · 7d${buzz.family ? " (família)" : ""}`);
      const heads = (buzz.headlines || []).slice(0, 3).map((h) =>
        `<a href="${h.url}" target="_blank" rel="noopener noreferrer">${escapeHtml(h.title)}</a> <span class="src">${escapeHtml(h.source)}${h.date ? " · " + formatSeenShort(h.date) : ""}</span>`
      ).join("<br>");
      parts.push(`<p class="drawer-row"><span class="chip buzz">Buzz</span> ${escapeHtml(bits.join(" · "))}</p>${heads ? `<p class="drawer-row headlines-mini">${heads}</p>` : ""}`);
    }
    const combo = comboFlag(w);
    if (combo && mv) {
      const src = mv.source_last ? `<a class="src" href="${mv.source_last}" target="_blank" rel="noopener noreferrer">histórico</a>` : "";
      parts.push(`<p class="drawer-row"><span class="chip combo">${escapeHtml(combo.label)}</span> ${money(mv.from_eur)} → ${money(mv.to_eur)} <span class="gap-pill ${mv.change_pct <= 0 ? "down" : "up"}">${pct(mv.change_pct)}</span> ${src}</p>`);
    }
    return parts.join("");
  }

  function rankedOffers(offers) {
    const copy = (offers || []).slice();
    copy.sort((a, b) => {
      const ap = a.price_eur != null ? 0 : isSearch(a) ? 2 : 1;
      const bp = b.price_eur != null ? 0 : isSearch(b) ? 2 : 1;
      if (ap !== bp) return ap - bp;
      if (a.price_eur != null && b.price_eur != null) {
        const ac = compareEur(a), bc = compareEur(b);
        if (ac != null && bc != null) return ac - bc;
        return a.price_eur - b.price_eur;
      }
      return 0;
    });
    return copy;
  }

  /* —— Typographic SVG watches (no logos, no photos) —— */
  function illustrate(w) {
    const ref = w.ref;
    const brand = w.brand;
    if (brand === "Cartier") {
      if (/WSTA/.test(ref)) return svgTank();
      if (/WSPN/.test(ref)) return svgPanthere();
      if (/WSBB/.test(ref)) return svgBallon();
      return svgSantos();
    }
    if (brand === "Panerai") return svgPanerai(ref);
    if (/126710BLRO/.test(ref)) return svgRound({ bezel: "pepsi", lume: true });
    if (/126500LN/.test(ref)) return svgChrono({ dial: "#F7F1E6", bezel: INK, tachy: true });
    if (/126610/.test(ref)) return svgRound({ bezel: INK, lume: true, pip: true });
    if (/279174|278274|126334/.test(ref)) return svgDatejust();
    if (/310\.30/.test(ref)) return svgChrono({ dial: "#1B1814", bezel: INK, tachy: true, light: true });
    if (/210\.30/.test(ref)) return svgRound({ bezel: "#2A3A44", wave: true, lume: true });
    if (/220\.10/.test(ref)) return svgAquaTerra();
    if (/131\.10/.test(ref)) return svgConstellation();
    return svgRound({ bezel: INK });
  }

  function svgWrap(inner, vb) {
    return `<svg viewBox="${vb || "0 0 120 148"}" aria-hidden="true">${inner}</svg>`;
  }

  function hands(cx, cy, r, color, hour, min) {
    const aH = (hour / 12) * Math.PI * 2 - Math.PI / 2;
    const aM = (min / 60) * Math.PI * 2 - Math.PI / 2;
    const hx = cx + Math.cos(aH) * r * 0.48;
    const hy = cy + Math.sin(aH) * r * 0.48;
    const mx = cx + Math.cos(aM) * r * 0.68;
    const my = cy + Math.sin(aM) * r * 0.68;
    return `<line x1="${cx}" y1="${cy}" x2="${hx}" y2="${hy}" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/>
      <line x1="${cx}" y1="${cy}" x2="${mx}" y2="${my}" stroke="${color}" stroke-width="1.4" stroke-linecap="round"/>
      <circle cx="${cx}" cy="${cy}" r="2" fill="${color}"/>`;
  }

  function minutePips(cx, cy, r, color, n) {
    let s = "";
    for (let i = 0; i < (n || 60); i++) {
      if (n === 12 && i % 1 === 0) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const x1 = cx + Math.cos(a) * (r - 4);
        const y1 = cy + Math.sin(a) * (r - 4);
        const x2 = cx + Math.cos(a) * (r - 1);
        const y2 = cy + Math.sin(a) * (r - 1);
        s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${i % 3 === 0 ? 1.6 : 0.8}"/>`;
      }
    }
    return s;
  }

  function hourMarks(cx, cy, r, color) {
    let s = "";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const long = i % 3 === 0;
      const x1 = cx + Math.cos(a) * (r - (long ? 7 : 5));
      const y1 = cy + Math.sin(a) * (r - (long ? 7 : 5));
      const x2 = cx + Math.cos(a) * (r - 1.5);
      const y2 = cy + Math.sin(a) * (r - 1.5);
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${long ? 1.8 : 1}"/>`;
    }
    return s;
  }

  function svgRound(opt) {
    const cx = 60, cy = 74, r = 42;
    let bezel = "";
    if (opt.bezel === "pepsi") {
      bezel = `<path d="M60 32 A42 42 0 0 1 60 116 L60 74 Z" fill="#8B1E1E"/>
        <path d="M60 32 A42 42 0 0 0 60 116 L60 74 Z" fill="#1E3A5F"/>
        <circle cx="60" cy="74" r="32" fill="#1B1814"/>`;
    } else {
      bezel = `<circle cx="${cx}" cy="${cy}" r="42" fill="${opt.bezel || INK}"/>
        <circle cx="${cx}" cy="${cy}" r="32" fill="${opt.wave ? "#0E2A36" : "#1B1814"}"/>
        ${opt.wave ? `<polygon points="60,36 63,42 57,42" fill="#F3EEE4"/>` : ""}`;
    }
    let wave = "";
    if (opt.wave) {
      wave = `<path d="M30 74 Q45 68 60 74 T90 74" fill="none" stroke="#9BB8C4" stroke-width=".7" opacity=".7"/>
        <path d="M30 80 Q45 74 60 80 T90 80" fill="none" stroke="#9BB8C4" stroke-width=".7" opacity=".5"/>
        <path d="M30 68 Q45 62 60 68 T90 68" fill="none" stroke="#9BB8C4" stroke-width=".7" opacity=".5"/>`;
    }
    const pips = opt.pip
      ? `<g fill="#F3EEE4">${[0,30,60,90,120,150,180,210,240,270,300,330].map((d,i)=>{
          const a = (d * Math.PI) / 180;
          const x = cx + Math.cos(a) * 37;
          const y = cy + Math.sin(a) * 37;
          return i % 3 === 0
            ? `<rect x="${x-1.2}" y="${y-2.2}" width="2.4" height="4.4" transform="rotate(${d} ${x} ${y})" fill="#F3EEE4"/>`
            : `<circle cx="${x}" cy="${y}" r="1.3"/>`;
        }).join("")}</g>`
      : "";
    const lume = opt.lume
      ? `<rect x="58.2" y="48" width="3.6" height="14" rx="1" fill="#E8D48A"/>
         <rect x="72" y="72.2" width="14" height="3.6" rx="1" fill="#E8D48A"/>`
      : hourMarks(cx, cy, 30, "#F3EEE4");
    const date = opt.lume
      ? `<rect x="82" y="69" width="10" height="10" fill="#F3EEE4"/><text x="87" y="77" text-anchor="middle" font-size="7" font-family="Newsreader, Georgia, serif" fill="${INK}">18</text>`
      : "";
    return svgWrap(`
      <rect x="58" y="20" width="4" height="10" fill="${INK}"/>
      <rect x="100" y="70" width="10" height="8" rx="1" fill="${INK}"/>
      ${bezel}${pips}${wave}${lume}${date}
      ${hands(cx, cy, 28, "#F3EEE4", 10, 8)}
      <circle cx="${cx}" cy="${cy}" r="42.6" fill="none" stroke="${INK}" stroke-width="1"/>
    `);
  }

  function svgChrono(opt) {
    const dial = opt.dial;
    const light = !!opt.light;
    const fg = light ? "#F3EEE4" : INK;
    const cx = 60, cy = 74;
    const subs = [
      [60, 56],
      [44, 80],
      [76, 80],
    ];
    return svgWrap(`
      <rect x="58" y="18" width="4" height="10" fill="${INK}"/>
      <circle cx="${cx}" cy="${cy}" r="44" fill="${opt.bezel}" />
      <circle cx="${cx}" cy="${cy}" r="34" fill="${dial}"/>
      ${opt.tachy ? `<circle cx="${cx}" cy="${cy}" r="40" fill="none" stroke="${light ? "#F3EEE4" : GOLD}" stroke-width=".6" stroke-dasharray="1.5 2.2"/>` : ""}
      ${subs.map(([x,y]) => `<circle cx="${x}" cy="${y}" r="8.5" fill="none" stroke="${fg}" stroke-width=".8"/>
        <line x1="${x}" y1="${y-6}" x2="${x}" y2="${y-2}" stroke="${fg}" stroke-width=".6"/>`).join("")}
      ${hands(cx, cy, 30, fg, 10, 12)}
      <circle cx="${cx}" cy="${cy}" r="44.5" fill="none" stroke="${INK}" stroke-width="1"/>
    `);
  }

  function svgDatejust() {
    const cx = 60, cy = 74, r = 42;
    let flute = "";
    for (let i = 0; i < 36; i++) {
      const a1 = (i / 36) * Math.PI * 2;
      const a2 = ((i + 0.5) / 36) * Math.PI * 2;
      const x1 = cx + Math.cos(a1) * r;
      const y1 = cy + Math.sin(a1) * r;
      const x2 = cx + Math.cos(a2) * (r + 3.5);
      const y2 = cy + Math.sin(a2) * (r + 3.5);
      const a3 = ((i + 1) / 36) * Math.PI * 2;
      const x3 = cx + Math.cos(a3) * r;
      const y3 = cy + Math.sin(a3) * r;
      flute += `<path d="M${x1} ${y1} L${x2} ${y2} L${x3} ${y3}" fill="${i % 2 ? GOLD : "#8A7A3A"}"/>`;
    }
    return svgWrap(`
      <rect x="58" y="20" width="4" height="8" fill="${INK}"/>
      <rect x="102" y="70" width="10" height="8" rx="1" fill="${INK}"/>
      <circle cx="${cx}" cy="${cy}" r="42" fill="${INK}"/>
      ${flute}
      <circle cx="${cx}" cy="${cy}" r="34" fill="#F7F1E6"/>
      ${hourMarks(cx, cy, 32, INK)}
      <rect x="84" y="69" width="10" height="10" fill="#F7F1E6" stroke="${INK}" stroke-width=".6"/>
      <circle cx="89" y="64" r="5.5" fill="none" stroke="${INK}" stroke-width=".7"/>
      ${hands(cx, cy, 28, INK, 2, 42)}
    `);
  }

  function svgAquaTerra() {
    const cx = 60, cy = 74;
    let teak = "";
    for (let i = 0; i < 9; i++) {
      const y = 50 + i * 5.4;
      teak += `<line x1="34" y1="${y}" x2="86" y2="${y}" stroke="#1B1814" stroke-width=".4" opacity=".25"/>`;
    }
    return svgWrap(`
      <rect x="58" y="20" width="4" height="10" fill="${INK}"/>
      <circle cx="${cx}" cy="${cy}" r="42" fill="${INK}"/>
      <circle cx="${cx}" cy="${cy}" r="34" fill="#F4EFE4"/>
      ${teak}
      ${hourMarks(cx, cy, 32, INK)}
      ${hands(cx, cy, 28, INK, 9, 14)}
    `);
  }

  function svgConstellation() {
    const cx = 60, cy = 74;
    const claws = [200, 230, 310, 340].map((d) => {
      const a = (d * Math.PI) / 180;
      const x = cx + Math.cos(a) * 44;
      const y = cy + Math.sin(a) * 44;
      return `<rect x="${x-2}" y="${y-5}" width="4" height="10" transform="rotate(${d+90} ${x} ${y})" fill="${INK}"/>`;
    }).join("");
    return svgWrap(`
      <rect x="58" y="22" width="4" height="8" fill="${INK}"/>
      <circle cx="${cx}" cy="${cy}" r="40" fill="${INK}"/>
      <circle cx="${cx}" cy="${cy}" r="32" fill="#F7F1E6"/>
      ${claws}
      <polygon points="60,60 62.2,67 70,67.2 63.8,71.6 66.2,79 60,74.8 53.8,79 56.2,71.6 50,67.2 57.8,67" fill="${GOLD}"/>
      ${hands(cx, cy, 26, INK, 3, 20)}
    `);
  }

  function svgSantos() {
    return svgWrap(`
      <rect x="30" y="36" width="60" height="76" rx="10" fill="${INK}"/>
      <rect x="36" y="44" width="48" height="60" rx="6" fill="#F7F1E6"/>
      ${[[36,44],[78,44],[36,98],[78,98],[36,71],[84,71],[57,44],[57,104]].map(([x,y],i)=>
        `<circle cx="${i===4?36:i===5?84:x}" cy="${y}" r="2.1" fill="${GOLD}"/>`
      ).join("")}
      <line x1="60" y1="52" x2="60" y2="58" stroke="${INK}" stroke-width="1.4"/>
      <line x1="60" y1="90" x2="60" y2="96" stroke="${INK}" stroke-width="1.4"/>
      <line x1="44" y1="74" x2="50" y2="74" stroke="${INK}" stroke-width="1.4"/>
      <line x1="70" y1="74" x2="76" y2="74" stroke="${INK}" stroke-width="1.4"/>
      ${hands(60, 74, 22, INK, 10, 8)}
      <rect x="90" y="70" width="8" height="8" fill="${INK}"/>
    `);
  }

  function svgTank() {
    return svgWrap(`
      <rect x="38" y="30" width="44" height="88" fill="${INK}"/>
      <rect x="34" y="38" width="8" height="72" fill="${INK}"/>
      <rect x="78" y="38" width="8" height="72" fill="${INK}"/>
      <rect x="44" y="40" width="32" height="68" fill="#F7F1E6"/>
      <line x1="60" y1="46" x2="60" y2="52" stroke="${INK}" stroke-width="1.2"/>
      <line x1="60" y1="96" x2="60" y2="102" stroke="${INK}" stroke-width="1.2"/>
      ${hands(60, 74, 20, INK, 1, 18)}
    `);
  }

  function svgPanthere() {
    return svgWrap(`
      <rect x="34" y="42" width="52" height="64" rx="14" fill="${INK}"/>
      <rect x="40" y="48" width="40" height="52" rx="10" fill="#F7F1E6"/>
      ${[12,3,6,9].map((h) => {
        const a = (h / 12) * Math.PI * 2 - Math.PI / 2;
        const x = 60 + Math.cos(a) * 18;
        const y = 74 + Math.sin(a) * 18;
        return `<text x="${x}" y="${y+3}" text-anchor="middle" font-size="7" font-family="Newsreader, Georgia, serif" fill="${INK}">${h===0?12:h}</text>`;
      }).join("")}
      ${hands(60, 74, 16, INK, 10, 50)}
    `);
  }

  function svgBallon() {
    return svgWrap(`
      <rect x="58" y="24" width="4" height="8" fill="${INK}"/>
      <circle cx="60" cy="76" r="40" fill="${INK}"/>
      <circle cx="60" cy="76" r="33" fill="#F7F1E6"/>
      ${[12,1,2,3,4,5,6,7,8,9,10,11].map((h) => {
        const a = (h / 12) * Math.PI * 2 - Math.PI / 2;
        const x = 60 + Math.cos(a) * 24;
        const y = 76 + Math.sin(a) * 24;
        return `<text x="${x}" y="${y+3}" text-anchor="middle" font-size="7" font-family="Newsreader, Georgia, serif" fill="${INK}">${h}</text>`;
      }).join("")}
      ${hands(60, 76, 20, "#2A4A8A", 2, 12)}
    `);
  }

  function svgPanerai(ref) {
    const due = /01123/.test(ref);
    const fg = due ? INK : "#F3EEE4";
    const dial = due ? "#F4EFE4" : "#1B1814";
    return svgWrap(`
      <rect x="28" y="34" width="62" height="80" rx="22" fill="${INK}"/>
      <rect x="33" y="39" width="52" height="70" rx="18" fill="${dial}"/>
      <rect x="90" y="66" width="12" height="16" rx="1" fill="${INK}"/>
      <rect x="88" y="62" width="4" height="24" rx="1" fill="${INK}"/>
      <text x="59" y="58" text-anchor="middle" font-size="10" font-family="Newsreader, Georgia, serif" fill="${fg}">12</text>
      <text x="46" y="80" text-anchor="middle" font-size="10" font-family="Newsreader, Georgia, serif" fill="${fg}">9</text>
      <text x="59" y="100" text-anchor="middle" font-size="10" font-family="Newsreader, Georgia, serif" fill="${fg}">6</text>
      ${hands(59, 74, 22, fg, 10, 8)}
    `);
  }

  /* —— Cards & drawer —— */
  let DATA = null;
  let TRENDS = null;
  let SOCIAL = null;
  let DEALS = null;
  let LISTINGS_HISTORY = null;
  let INDEX = null;
  let HISTORY = { snapshots: [] };
  let PHOTOS = {};
  let CREDITS = [];
  let charts = [];
  let drawerChart = null;
  let trendScatter = null;

  function norm(s) {
    return String(s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[\s.\-_/]/g, "");
  }
  function sourceHTML(src) {
    if (!src || !src.label) return "";
    const label = escapeHtml(src.label);
    if (src.url) {
      return `<a class="src" href="${src.url}" target="_blank" rel="noopener noreferrer" data-stop="1">${label}</a>`;
    }
    return `<span class="src">${label}</span>`;
  }
  function seriesFor(ref) {
    return (HISTORY.snapshots || [])
      .filter((p) => p.ref === ref && p.market_eur != null)
      .slice()
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }
  function sparkline(ref) {
    const pts = seriesFor(ref);
    if (pts.length < 3) return "";
    const vals = pts.map((p) => p.market_eur);
    const t0 = Date.parse(pts[0].date);
    const t1 = Date.parse(pts[pts.length - 1].date);
    const min = Math.min.apply(null, vals);
    const max = Math.max.apply(null, vals);
    const w = 88, h = 28, pad = 2;
    function x(p) {
      const r = t1 === t0 ? 0 : (Date.parse(p.date) - t0) / (t1 - t0);
      return pad + r * (w - 2 * pad);
    }
    function y(v) {
      const r = max === min ? 0.5 : (v - min) / (max - min);
      return h - pad - r * (h - 2 * pad);
    }
    const d = pts
      .map((p, i) => (i ? "L" : "M") + x(p).toFixed(1) + "," + y(p.market_eur).toFixed(1))
      .join(" ");
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${d}" fill="none" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  }
  function offerSource(o) {
    if (!o.seen) return "";
    return `<span class="osrc">${escapeHtml(formatSeenShort(o.seen))}</span>`;
  }
  function formatSeenShort(iso) {
    const [y, m, day] = String(iso).split("-").map(Number);
    const months = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
    if (!y || !m) return iso;
    const d = String(day) + " " + months[m - 1];
    return y === 2026 ? d : d + " " + y;
  }

  function photoPath(ref) {
    return "img/" + encodeURIComponent(ref) + ".webp";
  }

  function portrait(w, eager) {
    if (PHOTOS[w.ref]) {
      return `<img src="${photoPath(w.ref)}" alt="${escapeHtml(w.brand + " " + w.model)}" width="800" height="800" loading="${eager ? "eager" : "lazy"}" decoding="async">`;
    }
    return illustrate(w);
  }

  function offerButtons(w, limit) {
    const all = rankedOffers(w.offers);
    const direct = all.filter((o) => !offerLooksLikeSearch(o));
    let shown = direct.slice(0, limit);
    if (!shown.length && all.length) shown = all.slice(0, 1);
    const rest = all.length - shown.length;
    const links = shown.map((o) => {
      const search = offerLooksLikeSearch(o);
      const isAD = !search && o.type === "AD" && w.retail_pt_eur != null && o.price_eur === w.retail_pt_eur;
      const label = isAD ? "AD · " + shortSeller(o.seller) : shortSeller(o.seller);
      const priced = !search && o.price_eur != null;
      const price = priced ? money(o.price_eur) : (search ? "pesquisa" : "");
      const src = priced && o.seen && !isAD ? `<span class="osrc">${escapeHtml(formatSeenShort(o.seen))}</span>` : "";
      return `<a class="${search ? "search" : ""}" href="${o.url}" target="_blank" rel="noopener noreferrer" data-stop="1">
        <span class="seller">${escapeHtml(label)}</span>
        <span class="oprice">${price}${src}</span>
      </a>`;
    }).join("");
    const more = rest > 0
      ? `<button class="more" type="button" data-open="${escapeHtml(w.ref)}">+${rest}</button>`
      : (all.length ? "" : `<span class="more">sem ofertas</span>`);
    return links + more;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function modelDealStatus(w) {
    const ev = ((DEALS && DEALS.evaluated) || []).filter((e) => e.ref === w.ref && !e.bracelet_mismatch && !e.excluded_from_best_offer && !e.suspicious && !e.shipping_unavailable);
    if (!ev.length) return null;
    if (!marketIsValidated(w)) return "esperar";
    const th = (DEALS && DEALS.thresholds) || {};
    const lim = th.market_discount_pct != null ? th.market_discount_pct : 5;
    const dealRefs = new Set(((DEALS && DEALS.deals) || []).filter((d) => !d.bracelet_mismatch).map((d) => d.ref));
    if (ev.some((e) => e.qualifies === true) || dealRefs.has(w.ref)) return "comprar";
    ev.sort((a, b) => (a.gap_vs_market_pct != null ? a.gap_vs_market_pct : 999) - (b.gap_vs_market_pct != null ? b.gap_vs_market_pct : 999));
    if (ev[0].gap_vs_market_pct != null && ev[0].gap_vs_market_pct <= lim) return "perto";
    return "esperar";
  }
  function cardHTML(w) {
    const status = modelDealStatus(w);
    const statusLabel = { comprar: "Comprar", perto: "Perto", esperar: "Esperar" }[status];
    const tag = status ? `<span class="status-tag ${status}">${statusLabel}</span>` : "";
    const bracelet = w.bracelet_label || w.bracelet
      ? `<span class="bracelet-chip" title="${escapeHtml((w.bracelet_note || w.market_bracelet_note || (w.bracelet_source && w.bracelet_source.label) || "").toString())}">${escapeHtml(w.bracelet_label || w.bracelet)}</span>`
      : "";
    return `<article class="card" tabindex="0" role="button" data-ref="${escapeHtml(w.ref)}" aria-label="${escapeHtml(w.brand + " " + w.model)}">
      <div class="illu">${portrait(w)}${tag}</div>
      <p class="brand">${escapeHtml(w.brand)}</p>
      <h3 class="model">${escapeHtml(w.model)}</h3>
      ${bracelet}
      <div class="price-block">
        <p class="price${marketIsValidated(w) || w.market_eur == null ? "" : " market-dim"}"><span>Mercado ${money(w.market_eur)}</span>${sourceHTML(w.market_source)}${marketStatusHTML(w, true)}</p>
        ${w.retail_pt_eur != null ? `<p class="retail-line"><span>PVP PT ${money(w.retail_pt_eur)}</span>${sourceHTML(w.retail_source)}</p>` : ""}
        ${pricedOfferCount(w) ? `<p class="offer-count">${pricedOfferCount(w)} ${pricedOfferCount(w) === 1 ? "anúncio" : "anúncios"}</p>` : ""}
      </div>
    </article>`;
  }

  function filtered() {
    const brand = document.getElementById("f-brand").value;
    const gender = document.getElementById("f-gender").value;
    const signal = document.getElementById("f-signal").value;
    const sort = document.getElementById("f-sort").value;
    const sizeEl = document.getElementById("f-size");
    const priceEl = document.getElementById("f-price");
    const brEl = document.getElementById("f-bracelet");
    const size = sizeEl ? sizeEl.value : "";
    const price = priceEl ? priceEl.value : "";
    const bracelet = brEl ? brEl.value : "";
    const qEl = document.getElementById("f-search");
    const q = qEl ? norm(qEl.value) : "";
    let list = DATA.watches.slice();
    if (brand) list = list.filter((w) => w.brand === brand);
    if (gender) list = list.filter((w) => w.gender === gender);
    if (signal) list = list.filter((w) => w.signal === signal);
    if (size) list = list.filter((w) => w.case_size_mm != null && String(w.case_size_mm) === size);
    if (price) {
      const [loS, hiS] = price.split("-");
      const lo = loS === "" ? 0 : Number(loS);
      const hi = hiS === "" ? Infinity : Number(hiS);
      list = list.filter((w) => w.market_eur != null && w.market_eur >= lo && w.market_eur < hi);
    }
    if (bracelet) list = list.filter((w) => (w.bracelet || w.bracelet_label) === bracelet);
    if (q) {
      list = list.filter((w) => {
        const hay = norm([w.brand, w.model, w.ref].join(" "));
        return hay.indexOf(q) !== -1;
      });
    }
    const key = sort === "price" ? "market_eur" : sort === "premium" ? "premium_pct" : null;
    const brandOrder = { Rolex: 0, Omega: 1, Cartier: 2, Panerai: 3 };
    const idx = Object.fromEntries(DATA.watches.map((w, i) => [w.ref, i]));
    list.sort((a, b) => {
      if (key) {
        const av = a[key], bv = b[key];
        if (av == null && bv == null) return 0;
        if (av == null) return 1;
        if (bv == null) return -1;
        return av - bv;
      }
      const ba = brandOrder[a.brand] ?? 9;
      const bb = brandOrder[b.brand] ?? 9;
      return ba - bb || idx[a.ref] - idx[b.ref];
    });
    return list;
  }

  function renderGrid() {
    const list = filtered();
    const grid = document.getElementById("grid");
    const total = DATA.watches.length;
    document.getElementById("count").textContent =
      list.length === total ? `${total} referências` : `${list.length} de ${total}`;
    grid.innerHTML = list.length
      ? list.map(cardHTML).join("")
      : `<p class="empty-grid">Nenhum modelo corresponde à procura.</p>`;
    syncURL();
  }

  function syncURL() {
    const params = new URLSearchParams(location.search);
    const keep = {};
    if (params.get("open")) keep.open = params.get("open");
    if (params.get("shot")) keep.shot = params.get("shot");
    const next = new URLSearchParams();
    const map = [
      ["brand", "f-brand"],
      ["gender", "f-gender"],
      ["signal", "f-signal"],
      ["sort", "f-sort"],
      ["size", "f-size"],
      ["price", "f-price"],
      ["bracelet", "f-bracelet"],
    ];
    map.forEach(([key, id]) => {
      const el = document.getElementById(id);
      const val = el ? el.value : "";
      if (!val) return;
      if (key === "sort" && val === "brand") return;
      next.set(key, val);
    });
    const qEl = document.getElementById("f-search");
    const q = qEl ? qEl.value.trim() : "";
    if (q) next.set("q", q);
    Object.keys(keep).forEach((k) => next.set(k, keep[k]));
    const qs = next.toString();
    const url = (qs ? location.pathname + "?" + qs : location.pathname) + (location.hash || "");
    const cur = location.pathname + location.search + (location.hash || "");
    if (url !== cur) {
      history.replaceState(null, "", url);
    }
  }

  function applyURL() {
    const params = new URLSearchParams(location.search);
    ["brand", "gender", "signal", "sort", "size", "price", "bracelet"].forEach((key) => {
      const el = document.getElementById("f-" + key);
      if (el && params.has(key)) el.value = params.get(key);
    });
    const q0 = params.get("q");
    const qEl = document.getElementById("f-search");
    if (q0 && qEl) qEl.value = q0;
  }

  function fillSizeFilter() {
    const sel = document.getElementById("f-size");
    if (!sel) return;
    const by = new Map();
    (DATA.watches || []).forEach((w) => {
      if (w.case_size_mm == null) return;
      const key = String(w.case_size_mm);
      if (!by.has(key)) by.set(key, w.case_size_label || (String(w.case_size_mm).replace(".", ",") + " mm"));
    });
    const keys = Array.from(by.keys()).sort((a, b) => Number(a) - Number(b));
    const current = sel.value;
    sel.innerHTML = `<option value="">Todos</option>` + keys.map((k) =>
      `<option value="${k}">${escapeHtml(by.get(k))}</option>`
    ).join("");
    if (current && keys.indexOf(current) !== -1) sel.value = current;
  }

  function typeLabel(t) {
    return ({ AD: "AD", dealer: "dealer", marketplace: "mercado", CPO: "CPO" }[t] || t || "");
  }

  function historyForRef(ref) {
    const all = (LISTINGS_HISTORY && LISTINGS_HISTORY.listings) || {};
    const out = [];
    Object.keys(all).forEach((url) => {
      const rec = all[url];
      if (rec && rec.ref === ref) out.push(Object.assign({ url: url }, rec));
    });
    return out;
  }
  function daysBetween(a, b) {
    if (!a || !b) return 0;
    const da = new Date(a + "T12:00:00");
    const db = new Date(b + "T12:00:00");
    return Math.max(0, Math.round((db - da) / 86400000));
  }
  function listingHistoryHTML(ref) {
    const rows = historyForRef(ref);
    if (!rows.length) return "";
    rows.sort((a, b) => (a.status === "gone") - (b.status === "gone") || String(b.last_seen || "").localeCompare(String(a.last_seen || "")));
    const items = rows.map((r) => {
      const obs = r.price_observations || [];
      const last = obs[obs.length - 1] || {};
      const days = daysBetween(r.first_seen, r.last_seen || r.first_seen);
      const daysTxt = days > 0 ? days + " dias no ar" : "visto " + formatSeenShort(r.first_seen);
      let path = "";
      if (obs.length >= 2) path = " · " + obs.map((o) => money(o.price_eur)).join(" → ");
      const gone = r.status === "gone"
        ? `<span class="hist-gone">provavelmente vendido${r.gone_date ? " · " + formatSeenShort(r.gone_date) : ""}</span>`
        : "";
      return `<li class="${escapeHtml(r.status || "active")}">
        <span class="hist-seller">${escapeHtml(shortSeller(r.seller))}${r.country ? " · " + escapeHtml(r.country) : ""}</span>
        <span class="hist-price">${money(last.price_eur)}</span>
        <span class="hist-meta">${escapeHtml(daysTxt)}${path}</span>
        ${gone}
      </li>`;
    }).join("");
    return `<section class="hist"><h3>Histórico de anúncios</h3><ul>${items}</ul></section>`;
  }

  function openDrawer(ref) {
    openProduct(ref, true);
  }
  function openProduct(ref, push) {
    const w = DATA.watches.find((x) => x.ref === ref);
    if (!w) return;
    const root = document.getElementById("view-pdp");
    if (!root) return;
    const sales = w.demand && w.demand.sales_1y != null ? NUM.format(w.demand.sales_1y) : "—";
    const days = w.demand && w.demand.days_on_market != null ? NUM1.format(w.demand.days_on_market) : "—";
    const marketNote = (w.market_note || w.market_bracelet_note)
      ? ` <span class="info-icon" tabindex="0" title="${escapeHtml([w.market_note, w.market_bracelet_note].filter(Boolean).join(" "))}">ⓘ</span>`
      : "";
    const bracelet = (w.bracelet_label || w.bracelet)
      ? `<span class="bracelet-chip" title="${escapeHtml((w.bracelet_note || (w.bracelet_source && (w.bracelet_source.label + (w.bracelet_source.url ? " · " + w.bracelet_source.url : ""))) || "").toString())}">${escapeHtml(w.bracelet_label || w.bracelet)}</span>`
      : "";
    const marketBadge = (marketIsValidated(w) && w.signal && w.signal !== "—")
      ? `<span class="pill ${signalClass(w.signal)}">${escapeHtml(w.signal)}${w.premium_pct != null ? " · " + pct(w.premium_pct) : ""}</span>`
      : "";
    const ranked = rankedOffers(w.offers);
    const pricedN = pricedOfferCount(w);
    const offers = ranked
      .map((o) => {
        const search = offerLooksLikeSearch(o);
        const flag = search ? `<span class="tag-search">pesquisa</span>` : offerFlagTags(o, w);
        const cond = o.condition ? escapeHtml(o.condition) : "";
        const seen = o.seen ? "visto em " + formatSeen(o.seen) : "";
        let sourceBit = "";
        let sellerType = typeLabel(o.type);
        if (o.source === "Chrono24") {
          sourceBit = "Chrono24";
          sellerType = o.seller_type === "private" ? "particular" : (o.seller_type === "dealer" ? "dealer" : "");
        }
        const meta = [sourceBit, sellerType, offerCountry(o), cond, seen].filter(Boolean).join(" · ");
        const cmp = !search ? compareEur(o) : null;
        const priceTxt = !search && o.price_eur != null ? money(o.price_eur) : (search ? "pesquisa" : "abrir");
        let landed = "";
        if (!search && isImportOffer(o) && cmp != null) {
          landed = `<p class="offer-meta">custo final c/ IVA e portes ≈ ${money(cmp)}</p>`;
        }
        let ship = "";
        if (!search && o.shipping && !o.shipping_unavailable) {
          ship = `<p class="offer-meta">${escapeHtml(String(o.shipping).replace(/\u00a0/g, " "))}</p>`;
        }
        const excluded = !search && o.type !== "AD" && offerExcludedFromBest(o);
        const excludedNote = excluded ? `<p class="offer-meta excluded-note">fora da melhor oferta</p>` : "";
        const badges = !search && o.type !== "AD" && !excluded ? offerBadgesHTML(o, w) : "";
        const sellerName = (o.source === "Chrono24" && o.seller_type === "private") ? "Particular" : shortSeller(o.seller);
        return `<li class="${excluded ? "offer-excluded" : ""}">
          <a href="${o.url}" target="_blank" rel="noopener noreferrer">
            <div class="offer-top">
              <span class="offer-seller">${escapeHtml(sellerName)}${flag}</span>
              <span class="offer-price">${priceTxt}</span>
            </div>
            <p class="offer-meta">${meta}</p>
            ${!search ? promoLineHTML(o) : ""}
            ${landed}
            ${ship}
            ${excludedNote}
            ${badges}
          </a>
        </li>`;
      })
      .join("");
    const offersLabel = pricedN
      ? `Onde comprar · ${pricedN} ${pricedN === 1 ? "anúncio" : "anúncios"}`
      : "Onde comprar";
    root.innerHTML = `
      <nav class="crumb" aria-label="Navegação">
        <a href="#/">Início</a>
        <span aria-hidden="true">/</span>
        <a href="#/" data-filter="brand" data-value="${escapeHtml(w.brand)}">${escapeHtml(w.brand)}</a>
        <span aria-hidden="true">/</span>
        <span>${escapeHtml(w.model)}</span>
        <span aria-hidden="true">/</span>
        <span>${escapeHtml(w.ref)}</span>
      </nav>
      <article class="pdp">
        <div class="pdp-photo">${portrait(w, true)}</div>
        <div class="pdp-info">
          <p class="brand">${escapeHtml(w.brand)}</p>
          <h1 class="model" id="drawer-title">${escapeHtml(w.model)}</h1>
          <p class="ref">${escapeHtml(w.ref)}</p>
          ${bracelet}
          ${w.bracelet_note ? `<p class="spec-diff">${escapeHtml(w.bracelet_note)}</p>` : ""}
          ${w.spec_diff ? `<p class="spec-diff">${escapeHtml(w.spec_diff)}</p>` : ""}
          <div class="pdp-price">
            <div class="row${marketIsValidated(w) || w.market_eur == null ? "" : " market-unvalidated"}">
              <span class="label">Mercado</span>
              <span class="val">${money(w.market_eur)}</span>
              ${sourceHTML(w.market_source)}${marketNote}
              ${marketBadge}
              ${marketStatusHTML(w, false)}
            </div>
            <div class="row">
              <span class="label">Retalho PT</span>
              <span class="val">${money(w.retail_pt_eur)}</span>
              ${sourceHTML(w.retail_source)}
            </div>
          </div>
          ${bestOfferHTML(w)}
          ${listingHistoryHTML(w.ref)}
          ${seriesFor(w.ref).length >= 2 ? `<figure class="drawer-trend"><h3>Histórico de mercado</h3><div class="chart-wrap" style="height:160px"><canvas id="drawer-trend"></canvas></div></figure>` : ""}
          <dl class="stats">
            <div class="stat"><dt>Vendas a 1 ano</dt><dd>${sales}</dd></div>
            <div class="stat"><dt>Dias no mercado</dt><dd>${days}</dd></div>
          </dl>
          ${w.demand_source ? `<p class="market-note">${sourceHTML(w.demand_source)}</p>` : ""}
          ${drawerBuzzHTML(w)}
          <p class="onde-label">${offersLabel}</p>
          <ul class="offer-list offer-list-pdp">${offers}</ul>
        </div>
      </article>
    `;
    if (push) {
      const target = "#/p/" + encodeURIComponent(w.ref);
      if (location.hash !== target) history.pushState(null, "", location.pathname + location.search + target);
    }
    showView("pdp");
    renderDrawerTrend(w.ref);
    window.scrollTo(0, 0);
  }

  function showView(name) {
    const ids = {
      listing: "view-listing",
      pdp: "view-pdp",
      oportunidades: "view-oportunidades",
      tendencias: "view-tendencias",
    };
    Object.keys(ids).forEach((k) => {
      const el = document.getElementById(ids[k]);
      if (el) el.hidden = k !== name;
    });
    document.querySelectorAll(".cat-nav a").forEach((a) => {
      const href = a.getAttribute("href") || "";
      const dest = name === "oportunidades" && href.indexOf("oportunidades") !== -1
        || name === "tendencias" && href.indexOf("tendencias") !== -1
        || (name === "listing" && href === "#/" && a.hasAttribute("data-filter") && (
          (a.getAttribute("data-filter") === "brand" && document.getElementById("f-brand") && document.getElementById("f-brand").value === a.getAttribute("data-value"))
          || (a.getAttribute("data-filter") === "gender" && document.getElementById("f-gender") && document.getElementById("f-gender").value === a.getAttribute("data-value"))
        ));
      a.classList.toggle("is-active", !!dest);
    });
    if (name === "tendencias") {
      if (typeof renderCharts === "function") {
        requestAnimationFrame(() => { renderCharts(); renderRankChart(); });
      }
    }
    if (name === "listing") renderGrid();
  }

  function routeFromLocation() {
    const params = new URLSearchParams(location.search);
    if (params.get("shot") === "oportunidades") return { view: "oportunidades" };
    if (params.get("shot") === "tendencias" || params.get("shot") === "mercado") return { view: "tendencias" };
    const hash = location.hash || "#/";
    const m = hash.match(/^#\/p\/([^?]+)/);
    if (m) return { view: "pdp", ref: decodeURIComponent(m[1]) };
    if (hash.indexOf("oportunidades") !== -1) return { view: "oportunidades" };
    if (hash.indexOf("tendencias") !== -1 || hash.indexOf("mercado") !== -1) return { view: "tendencias" };
    const openRef = params.get("open");
    if (openRef) return { view: "pdp", ref: openRef };
    return { view: "listing" };
  }

  function applyRoute() {
    const r = routeFromLocation();
    if (r.view === "pdp" && r.ref) {
      openProduct(r.ref, false);
      return;
    }
    showView(r.view);
  }

  function renderDrawerTrend(ref) {
    if (drawerChart) {
      drawerChart.destroy();
      drawerChart = null;
    }
    const canvas = document.getElementById("drawer-trend");
    const pts = seriesFor(ref);
    if (!canvas || !window.Chart || pts.length < 2) return;
    drawerChart = new Chart(canvas, {
      type: "line",
      data: {
        labels: pts.map((p) => formatSeenShort(p.as_of || p.date)),
        datasets: [{
          data: pts.map((p) => p.market_eur),
          borderColor: INK,
          backgroundColor: "transparent",
          borderWidth: 1.4,
          pointRadius: 3,
          pointBackgroundColor: INK,
          tension: 0,
          spanGaps: false,
        }],
      },
      options: {
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: MUTED, maxRotation: 0 } },
          y: {
            grid: { color: "rgba(27,24,20,.08)", drawBorder: false },
            ticks: { color: MUTED, callback: (v) => NUM.format(v) },
          },
        },
      },
    });
  }

  function closeDrawer() {
    if (drawerChart) {
      drawerChart.destroy();
      drawerChart = null;
    }
    const target = "#/";
    if (location.hash !== target) history.pushState(null, "", location.pathname + location.search + target);
    showView("listing");
    window.scrollTo(0, 0);
  }

  function formatSeen(iso) {
    const [y, m, day] = iso.split("-").map(Number);
    const months = ["jan.","fev.","mar.","abr.","mai.","jun.","jul.","ago.","set.","out.","nov.","dez."];
    if (!y || !m) return iso;
    return `${day} ${months[m - 1]} ${y}`;
  }

  /* —— Charts —— */
  function chartDefaults() {
    if (!window.Chart) return;
    Chart.defaults.font.family = '"Instrument Sans", system-ui, sans-serif';
    Chart.defaults.font.size = 11;
    Chart.defaults.color = MUTED;
    Chart.defaults.borderColor = "rgba(27,24,20,.12)";
    Chart.defaults.animation = false;
    Chart.defaults.plugins.legend.display = false;
    Chart.defaults.plugins.tooltip.backgroundColor = INK;
    Chart.defaults.plugins.tooltip.titleColor = "#F3EEE4";
    Chart.defaults.plugins.tooltip.bodyColor = "#F3EEE4";
    Chart.defaults.plugins.tooltip.cornerRadius = 0;
    Chart.defaults.plugins.tooltip.padding = 10;
  }

  function makeBar(id, labels, values, opt) {
    const ctx = document.getElementById(id);
    if (!ctx || !window.Chart) return;
    const colors = (values || []).map((v) => {
      if (opt && opt.signed) return v >= 0 ? UP : DOWN;
      return opt && opt.color ? opt.color : NAVY;
    });
    const ch = new Chart(ctx, {
      type: "bar",
      data: {
        labels,
        datasets: [{ data: values, backgroundColor: colors, borderWidth: 0, barPercentage: 0.62, categoryPercentage: 0.7 }],
      },
      options: {
        indexAxis: opt && opt.horizontal ? "y" : "x",
        maintainAspectRatio: false,
        responsive: true,
        scales: {
          x: {
            grid: { color: "rgba(27,24,20,.08)", drawBorder: false },
            ticks: {
              color: MUTED,
              maxRotation: 0,
              autoSkip: true,
              callback: function (value) {
                if (opt && opt.horizontal) {
                  if (opt.pct) return value;
                  if (opt.money || opt.xMoney) return NUM.format(value);
                  return value;
                }
                return this.getLabelForValue(value);
              },
            },
          },
          y: {
            grid: { color: opt && opt.horizontal ? "rgba(27,24,20,.08)" : "transparent", drawBorder: false },
            ticks: {
              color: MUTED,
              autoSkip: false,
              callback: function (value) {
                if (opt && opt.horizontal) return this.getLabelForValue(value);
                if (opt && opt.yMoney) return NUM.format(value);
                return value;
              },
            },
          },
        },
        plugins: {
          tooltip: {
            callbacks: {
              label: (c) => {
                const v = c.raw;
                if (opt && opt.pct) return pct(v);
                if (opt && (opt.xMoney || opt.yMoney || opt.money)) return money(v);
                return opt && opt.unit ? NUM.format(v) + " " + opt.unit : String(v);
              },
            },
          },
        },
      },
    });
    charts.push(ch);
  }

  let rankShowAll = false;
  let buzzShowAll = false;

  function renderRankChart() {
    const rank = (DATA.aggregates.ranking_premium || [])
      .filter((r) => r.premium_pct != null)
      .slice()
      .sort((a, b) => b.premium_pct - a.premium_pct);
    const total = rank.length;
    const list = (!rankShowAll && total > 20) ? rank.slice(0, 10).concat(rank.slice(-10)) : rank;
    const labels = list.map((r) => r.ref);
    const rankWrap = document.querySelector("#chart-rank") && document.querySelector("#chart-rank").closest(".chart-wrap");
    if (rankWrap) rankWrap.style.height = Math.max(380, list.length * 22) + "px";
    document.getElementById("cap-rank").innerHTML = `<span class="src">WatchCharts · retalho PT · 17 nov 2026</span>`;
    const toggle = document.getElementById("rank-toggle");
    if (toggle) {
      toggle.hidden = total <= 20;
      toggle.textContent = rankShowAll ? "Top/bottom 10" : "Ver todos (" + NUM.format(total) + ")";
    }
    const canvas = document.getElementById("chart-rank");
    const existing = canvas && window.Chart && Chart.getChart(canvas);
    if (existing) {
      existing.destroy();
      charts = charts.filter((c) => c !== existing);
    }
    makeBar("chart-rank", labels, list.map((r) => r.premium_pct), { horizontal: true, signed: true, pct: true });
  }

  function renderCharts() {
    charts.forEach((c) => c.destroy());
    charts = [];
    const brands = DATA.aggregates.by_brand;
    const bLabels = brands.map((b) => b.brand);
    const srcChip = `<span class="src">WatchCharts · 17 nov 2026</span>`;
    document.getElementById("cap-premium").innerHTML = srcChip;
    document.getElementById("cap-median").innerHTML = srcChip;
    document.getElementById("cap-sales").innerHTML = `<span class="src">WatchCharts · vendas 1A · 17 nov 2026</span>`;

    makeBar("chart-premium", bLabels, brands.map((b) => b.avg_premium_pct), { signed: true, pct: true });
    makeBar("chart-median", bLabels, brands.map((b) => b.median_market_eur), { color: NAVY, money: true, yMoney: true });
    makeBar("chart-sales", bLabels, brands.map((b) => b.total_sales_1y), { color: GOLD, money: false, yMoney: true, unit: "vendas" });

    const yearly = (INDEX.charts || []).find((c) => c.id === "wc-yearly");
    if (yearly) {
      document.getElementById("cap-yearly").innerHTML =
        `<a class="src" href="${yearly.source_url}" target="_blank" rel="noopener">${escapeHtml(yearly.source)}</a>`;
      makeBar("chart-yearly", yearly.labels, yearly.values, { signed: true, pct: true });
    }

    renderRankChart();
    renderBrandTrend();

    const snaps = document.getElementById("snapshots");
    const wc = (INDEX.charts || []).find((c) => c.id === "wc-index-snapshot");
    const cp = (INDEX.charts || []).find((c) => c.id === "chronopulse");
    function chg(n) {
      if (n == null) return "—";
      return (n > 0 ? "+" : "") + NUM1.format(n) + " %";
    }
    let html = "";
    if (wc) {
      html += `<div class="snap">
        <p class="kicker">WatchCharts Overall</p>
        <p class="snap-val">${NUM.format(wc.value)}</p>
        <p class="snap-meta"><b>1A ${chg(wc.changes["1y"])}</b> · 1M ${chg(wc.changes["1m"])} · 5A ${chg(wc.changes["5y"])} · 13 nov. 2026</p>
      </div>`;
    }
    if (cp) {
      html += `<div class="snap">
        <p class="kicker">ChronoPulse</p>
        <p class="snap-val">${NUM.format(cp.value)}</p>
        <p class="snap-meta"><b>12M ${chg(cp.changes["12m"])}</b> · T3 ${chg(cp.changes.q3_2026)} · fecho set. 2026</p>
      </div>`;
    }
    snaps.innerHTML = html;
  }

  function renderBrandTrend() {
    const canvas = document.getElementById("chart-trend");
    const cap = document.getElementById("cap-trend");
    if (!canvas || !window.Chart) return;
    const byRef = {};
    (HISTORY.snapshots || []).forEach((p) => {
      if (p.market_eur == null || !p.ref) return;
      (byRef[p.ref] = byRef[p.ref] || []).push(p);
    });
    Object.keys(byRef).forEach((r) => {
      byRef[r].sort((a, b) => (a.date < b.date ? -1 : 1));
    });
    const refs = Object.keys(byRef).filter((r) => byRef[r].length >= 3);
    if (!refs.length) {
      if (cap) cap.textContent = "Ainda não há três pontos históricos públicos na mesma referência.";
      return;
    }
    const dates = Array.from(new Set(refs.flatMap((r) => byRef[r].map((p) => p.date)))).sort();
    const palette = [INK, GOLD, NAVY, UP, DOWN, MUTED];
    const datasets = refs.map((r, i) => {
      const map = Object.fromEntries(byRef[r].map((p) => [p.date, p.market_eur]));
      return {
        label: r,
        data: dates.map((d) => (map[d] != null ? map[d] : null)),
        borderColor: palette[i % palette.length],
        backgroundColor: "transparent",
        borderWidth: 1.4,
        pointRadius: 3,
        pointBackgroundColor: palette[i % palette.length],
        tension: 0,
        spanGaps: false,
      };
    });
    const ch = new Chart(canvas, {
      type: "line",
      data: { labels: dates.map((d) => formatSeenShort(d)), datasets },
      options: {
        maintainAspectRatio: false,
        plugins: {
          legend: { display: true, position: "bottom", labels: { boxWidth: 10, color: MUTED, font: { size: 10 } } },
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: MUTED, maxRotation: 0 } },
          y: {
            grid: { color: "rgba(27,24,20,.08)", drawBorder: false },
            ticks: { color: MUTED, callback: (v) => NUM.format(v) },
          },
        },
      },
    });
    charts.push(ch);
    if (cap) {
      cap.innerHTML = "Pontos reais de páginas WatchCharts e instantâneos da Wayback Machine, convertidos com a taxa BCE do dia. As linhas ligam apenas datas medidas; não interpolámos valores intermédios.";
    }
  }


  function priceBarHTML(e) {
    const vals = [e.compare_eur, e.market_eur, e.retail_pt_eur].filter((v) => v != null);
    if (e.compare_eur == null || vals.length < 2) return "";
    const lo = Math.min.apply(null, vals) * 0.95;
    const hi = Math.max.apply(null, vals) * 1.05;
    const span = hi - lo || 1;
    const pos = (v) => Math.max(0, Math.min(100, ((v - lo) / span) * 100));
    const belowMarket = e.market_eur == null || e.compare_eur <= e.market_eur;
    const segLo = e.market_eur != null ? Math.min(pos(e.compare_eur), pos(e.market_eur)) : pos(e.compare_eur);
    const segHi = e.market_eur != null ? Math.max(pos(e.compare_eur), pos(e.market_eur)) : pos(e.compare_eur);
    const markers = [`<span class="pb-marker pb-listing" style="left:${pos(e.compare_eur)}%" title="Anúncio ${money(e.compare_eur)}"></span>`];
    if (e.market_eur != null) markers.push(`<span class="pb-marker pb-tick" style="left:${pos(e.market_eur)}%" title="Mercado ${money(e.market_eur)}"></span>`);
    if (e.retail_pt_eur != null) markers.push(`<span class="pb-marker pb-tick pb-retail" style="left:${pos(e.retail_pt_eur)}%" title="PVP PT ${money(e.retail_pt_eur)}"></span>`);

    // the listing price is already shown big above the bar; label only the reference points
    const pts = [];
    if (e.market_eur != null) pts.push({ p: pos(e.market_eur), html: `Mercado ${money(e.market_eur)}` });
    if (e.retail_pt_eur != null) pts.push({ p: pos(e.retail_pt_eur), html: `PVP ${money(e.retail_pt_eur)}` });
    pts.sort((a, b) => a.p - b.p);
    const rows = pts.length ? [0] : [];
    for (let i = 1; i < pts.length; i++) {
      const close = (pts[i].p - pts[i - 1].p) < 34;
      rows.push(close ? (rows[i - 1] === 0 ? 1 : 0) : 0);
    }
    const labelsHTML = pts.map((pt, i) => {
      const align = pt.p < 12 ? "left" : pt.p > 88 ? "right" : "center";
      return `<span class="pb-vlabel align-${align}" style="left:${pt.p}%;top:${rows[i] ? "16px" : "0"}">${pt.html}</span>`;
    }).join("");

    const srcBits = [];
    if (e.market_eur != null) srcBits.push(sourceHTML(e.market_source));
    if (e.retail_pt_eur != null) srcBits.push(sourceHTML(e.retail_source));

    return `<div class="price-bar">
      <div class="price-bar-track">
        <span class="pb-seg ${belowMarket ? "down" : "up"}" style="left:${segLo}%;width:${Math.max(0, segHi - segLo)}%"></span>
        ${markers.join("")}
      </div>
      <div class="price-bar-vlabels">${labelsHTML}</div>
      ${srcBits.length ? `<p class="price-bar-src">${srcBits.join(" ")}</p>` : ""}
    </div>`;
  }

  function buyCardHTML(m) {
    const e = m.best;
    const w = m.w || { ref: m.ref, brand: e.brand, model: e.model };
    const statusLabel = { comprar: "Comprar", perto: "Perto", esperar: "Esperar" }[m.status];
    const dealerName = shortSeller(e.seller);
    const countryBit = e.country ? " · " + escapeHtml(e.country) : "";
    const seenBit = e.seen ? " · " + formatSeenShort(e.seen) : "";
    const landedTitle = ((DEALS && DEALS.thresholds) || {}).landed_formula || "";
    const importChip = e.import_flag
      ? `<span class="chip import" title="${escapeHtml(landedTitle)}">custo final c/ IVA e portes ≈ ${money(e.compare_eur)}</span>`
      : "";
    const gapMarket = (m.validated && e.gap_vs_market_pct != null)
      ? `<span class="gap-pill ${e.gap_vs_market_pct <= 0 ? "down" : "up"}">${pct(e.gap_vs_market_pct)} vs mercado</span>`
      : (m.validated === false ? `<span class="market-val-tag no">Mercado não confirmado por anúncios</span>` : "");
    const gapRetail = (e.retail_pt_eur != null && e.gap_vs_retail_pct != null)
      ? `<span class="gap-pill ${e.gap_vs_retail_pct <= 0 ? "down" : "up"}">${pct(e.gap_vs_retail_pct)} vs PVP</span>`
      : "";
    const countTxt = m.count > 1 ? `<p class="buy-count">${NUM.format(m.count)} anúncios verificados</p>` : "";
    return `<article class="buy-card ${m.status}">
      <div class="illu">${portrait(w, true)}</div>
      <div class="buy-card-body">
        <div class="buy-head">
          <div>
            <p class="brand">${escapeHtml(w.brand || e.brand || "")}</p>
            <h3 class="model">${escapeHtml(w.model || e.model || m.ref)}</h3>
          </div>
          <span class="status-badge ${m.status}">${statusLabel}</span>
        </div>
        <p class="buy-price"><a href="${e.url}" target="_blank" rel="noopener noreferrer" data-stop="1">${money(e.listing_eur)}</a></p>
        <div class="chip-row">
          <span class="chip dealer">${escapeHtml(dealerName)}${countryBit}${seenBit}</span>
          ${importChip}
        </div>
        ${priceBarHTML(e)}
        <div class="chip-row gap-row">${gapMarket}${gapRetail}</div>
        <a class="buy-cta" href="${e.url}" target="_blank" rel="noopener noreferrer" data-stop="1">Ver anúncio ↗ ${escapeHtml(dealerName)}</a>
        ${e.caveat ? `<p class="caveat" tabindex="0" title="${escapeHtml(e.caveat)}">⚠ verificar condição/papéis</p>` : ""}
        ${countTxt}
      </div>
    </article>`;
  }

  function esperarRowHTML(m) {
    const e = m.best;
    const w = m.w || { ref: m.ref, brand: e.brand, model: e.model };
    const thumb = PHOTOS[w.ref] ? `<img src="${photoPath(w.ref)}" alt="" width="56" height="56">` : "";
    const validated = marketIsValidated(w);
    const gap = (validated && e.gap_vs_market_pct != null) ? pct(e.gap_vs_market_pct) : "não confirmado";
    return `<li>
      <a href="${e.url}" target="_blank" rel="noopener noreferrer">
        <span class="quase-thumb">${thumb}</span>
        <span class="quase-body">
          <span class="quase-name">${escapeHtml((w.brand || e.brand || "") + " " + (w.model || e.model || m.ref))}</span>
          <span class="quase-meta">${escapeHtml(shortSeller(e.seller))}${e.seen ? " · " + formatSeenShort(e.seen) : ""}</span>
        </span>
        <span class="quase-gap ${validated ? "up" : "muted"}">${escapeHtml(gap)}</span>
      </a>
    </li>`;
  }

  function renderDeals() {
    const root = document.getElementById("deals");
    if (!root) return;
    const ev = (DEALS && DEALS.evaluated) || [];
    if (!ev.length) {
      root.innerHTML = `<p class="deal-empty"><em>Sem dados de oportunidades.</em></p>`;
      return;
    }
    const dealsList = (DEALS && DEALS.deals) || [];
    const th = (DEALS && DEALS.thresholds) || {};
    const lim = th.market_discount_pct != null ? th.market_discount_pct : 5;
    const margin = th.allocated_retail_margin_pct != null ? th.allocated_retail_margin_pct : 5;
    const updated = DEALS && DEALS.updated ? formatSeenShort(DEALS.updated) : "";
    const dealRefs = new Set(dealsList.map((d) => d.ref));

    const byWatch = {};
    (DATA.watches || []).forEach((w) => { byWatch[w.ref] = w; });

    const byRef = {};
    ev.forEach((e) => { (byRef[e.ref] = byRef[e.ref] || []).push(e); });

    const models = Object.keys(byRef).map((ref) => {
      const items = byRef[ref];
      const comparable = items.filter((e) => !e.bracelet_mismatch && !e.excluded_from_best_offer && !e.suspicious && !e.shipping_unavailable);
      const pool = comparable.length ? comparable : items;
      const sorted = pool.slice().sort((a, b) => {
        if (a.gap_vs_market_pct != null && b.gap_vs_market_pct != null) return a.gap_vs_market_pct - b.gap_vs_market_pct;
        if (a.gap_vs_market_pct != null) return -1;
        if (b.gap_vs_market_pct != null) return 1;
        return (a.compare_eur || 0) - (b.compare_eur || 0);
      });
      const best = sorted[0];
      const wRef = byWatch[ref];
      const validated = marketIsValidated(wRef);
      const qualifies = validated && (comparable.some((e) => e.qualifies === true) || (comparable.length && dealRefs.has(ref)));
      let status = "esperar";
      if (qualifies) status = "comprar";
      else if (validated && best.gap_vs_market_pct != null && best.gap_vs_market_pct <= lim) status = "perto";
      return { ref, best, count: items.length, status, w: wRef, validated };
    });

    const order = { comprar: 0, perto: 1, esperar: 2 };
    models.sort((a, b) => {
      if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
      const av = a.best.gap_vs_market_pct, bv = b.best.gap_vs_market_pct;
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      return av - bv;
    });

    const nComprar = models.filter((m) => m.status === "comprar").length;
    const nPerto = models.filter((m) => m.status === "perto").length;
    const nEsperar = models.filter((m) => m.status === "esperar").length;

    let cards = models.filter((m) => m.status !== "esperar");
    let rest = models.filter((m) => m.status === "esperar");
    if (cards.length < 3 && rest.length) {
      cards = cards.concat(rest.splice(0, 3 - cards.length));
    }

    const stripHTML = `<div class="deal-strip">
      <div class="deal-strip-nums">
        <span class="strip-chip comprar"><b>${nComprar}</b> Comprar</span>
        <span class="strip-chip perto"><b>${nPerto}</b> Perto</span>
        <span class="strip-chip esperar"><b>${nEsperar}</b> Esperar</span>
      </div>
      <p class="deal-rule">Comprar = ≤ mercado −${NUM1.format(lim)} %, ou ≤ PVP +${NUM1.format(margin)} % nos modelos a prémio — só com mercado confirmado por anúncios (±15 %)
        <span class="info-icon" tabindex="0" title="${escapeHtml(th.landed_formula || "")}">ⓘ</span>
        · ${NUM.format(ev.length)} anúncios exactos verificados · ${escapeHtml(updated)}</p>
    </div>`;

    const headline = nComprar === 0
      ? `<p class="deal-headline">Nada abaixo do mercado hoje. Os mais próximos:</p>`
      : "";

    root.innerHTML = `${stripHTML}${headline}
      <div class="buy-grid">${cards.map(buyCardHTML).join("")}</div>
      ${rest.length ? `<details class="esperar-details"><summary>Esperar · ${rest.length} modelo${rest.length === 1 ? "" : "s"}</summary><ul class="quase-list">${rest.map(esperarRowHTML).join("")}</ul></details>` : ""}`;
  }

  const BUZZ_BARS = [
    { id: "speedmaster", label: "Omega Speedmaster", thumb: "310.30.42.50.01.001", outlier: true },
    { id: "datejust", label: "Rolex Datejust", thumb: "126334" },
    { id: "daytona", label: "Rolex Daytona", thumb: "126500LN-0001" },
    { id: "daydate", label: "Rolex Day-Date", thumb: "228238" },
    { id: "submariner", label: "Rolex Submariner", thumb: "126610LN" },
    { id: "santos", label: "Cartier Santos", thumb: "WSSA0029" },
    { id: "tank", label: "Cartier Tank", thumb: "WSTA0042" },
    { id: "op", label: "Oyster Perpetual", thumb: "134300-0006" },
    { id: "yachtmaster", label: "Rolex Yacht-Master", thumb: "126622" },
    { id: "explorer", label: "Rolex Explorer", thumb: "224270" },
    { id: "milgauss", label: "Rolex Milgauss", thumb: "116400GV-0002" },
    { id: "airking", label: "Rolex Air-King", thumb: "126900" },
    { id: "pepsi", label: "GMT Pepsi", thumb: "126710BLRO" },
    { id: "luminor", label: "Panerai Luminor", thumb: "PAM01314" },
    { id: "batman", label: "GMT Batman", thumb: "126710BLNR" },
    { id: "bruce", label: "GMT Bruce Wayne", thumb: "126710GRNR" },
    { id: "rootbeer", label: "GMT Root Beer", thumb: "126711CHNR" },
    { id: "dsotm", label: "Dark Side of the Moon", thumb: "311.92.44.51.01.007" },
    { id: "pistachio", label: "OP Pistachio", thumb: "134300-0006" },
    { id: "ballon", label: "Ballon Bleu", thumb: "WSBB0062" },
  ];

  function shortXAsOf(s) {
    const raw = s || "";
    const m = String(raw).match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
    if (!m) return raw || "19 nov 2026";
    const months = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
    return Number(m[3]) + " " + months[Number(m[2]) - 1] + ", " + m[4] + ":" + m[5] + " Lisbon";
  }
  function queryById(id) {
    return xQueries().find((q) => q.id === id) || null;
  }

  function sparklineSVG(daily) {
    if (!daily || daily.length < 2) return "";
    const pts = daily.filter((d) => d.date >= "2026-11-13" && d.date <= "2026-11-19");
    if (pts.length < 2) return "";
    const w = 72, h = 28, pad = 1;
    const vals = pts.map((p) => p.count);
    const max = Math.max.apply(null, vals.concat([1]));
    const step = (w - pad * 2) / (pts.length - 1);
    const coord = (i, v) => {
      const x = pad + i * step;
      const y = h - pad - (v / max) * (h - pad * 2);
      return x.toFixed(1) + "," + y.toFixed(1);
    };
    const line = pts.map((p, i) => coord(i, p.count)).join(" ");
    const last = pts[pts.length - 1];
    const lastPt = coord(pts.length - 1, last.count);
    const [lx, ly] = lastPt.split(",");
    return `<svg class="buzz-spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><polyline points="${line}" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="${lx}" cy="${ly}" r="1.6" fill="currentColor"/></svg>`;
  }

  function renderTrendScatter(points) {
    if (trendScatter) {
      trendScatter.destroy();
      trendScatter = null;
    }
    const canvas = document.getElementById("trend-scatter");
    if (!canvas || !window.Chart || !points.length) return;
    if (typeof chartDefaults === "function") chartDefaults();
    trendScatter = new Chart(canvas, {
      type: "scatter",
      data: {
        datasets: [{
          data: points.map((p) => ({ x: p.x, y: p.y, ref: p.ref })),
          backgroundColor: points.map((p) => p.y >= 0 ? "rgba(166,60,36,.85)" : "rgba(62,90,70,.85)"),
          borderWidth: 0,
          pointStyle: "rect",
          pointRadius: 5,
          pointHoverRadius: 6,
        }],
      },
      options: {
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => {
                const i = items[0] && items[0].dataIndex;
                return i == null ? "" : points[i].label;
              },
              label: (item) => {
                const p = points[item.dataIndex];
                const fam = p.family ? " (família)" : "";
                return [
                  "X 7d: " + NUM.format(p.x) + fam,
                  "Preço: " + pct(p.y) + " · " + p.period,
                ];
              },
            },
          },
        },
        scales: {
          x: {
            title: { display: true, text: "Posts X, 7 dias", color: MUTED },
            grid: { color: "rgba(27,24,20,.08)", drawBorder: false },
            ticks: { color: MUTED, callback: (v) => NUM.format(v) },
          },
          y: {
            title: { display: true, text: "Variação de mercado %", color: MUTED },
            grid: { color: "rgba(27,24,20,.08)", drawBorder: false },
            ticks: { color: MUTED, callback: (v) => pct(v) },
          },
        },
        onClick: (ev, els) => {
          if (!els.length) return;
          const p = points[els[0].index];
          if (p && p.ref) openDrawer(p.ref);
        },
      },
    });
  }

  function renderTrends() {
    const root = document.getElementById("trends");
    if (!root) return;
    const items = (TRENDS && TRENDS.items) || [];
    const featured = (TRENDS && TRENDS.headlines_featured) || [];
    const failed = (TRENDS && TRENDS.feeds_failed) || [];
    const insta = (SOCIAL && SOCIAL.instagram) || {};
    const xAsOf = (SOCIAL && SOCIAL.x && SOCIAL.x.as_of) || "19 nov 2026";
    const sm = queryById("speedmaster");
    const dj = queryById("datejust");
    const pepsiQ = queryById("pepsi");
    const spikeDay = (sm && sm.daily || []).find((d) => d.date === "2026-11-19");
    const pepsiWatch = (DATA.watches || []).find((w) => w.ref === "126710BLRO");
    const pepsiMove = priceMoveFor("126710BLRO");
    const combo = pepsiWatch && comboFlag(pepsiWatch);

    const barRows = BUZZ_BARS.map((meta) => {
      const q = queryById(meta.id);
      if (!q || q.total == null) return null;
      return Object.assign({}, meta, { q, total: q.total, daily: q.daily || [] });
    }).filter(Boolean).sort((a, b) => b.total - a.total);
    const second = barRows.find((r) => !r.outlier);
    const capAt = second ? second.total : Math.max.apply(null, barRows.map((r) => r.total).concat([1]));

    const scatterPts = [];
    const moves = (TRENDS && TRENDS.price_move) || {};
    (DATA.watches || []).forEach((w) => {
      const mv = moves[w.ref];
      if (!mv || mv.change_pct == null) return;
      const buzz = buzzFor(w);
      if (buzz.x_7d == null) return;
      scatterPts.push({
        ref: w.ref,
        label: w.brand + " " + w.model,
        x: buzz.x_7d,
        y: mv.change_pct,
        family: !!buzz.family,
        period: formatSeenShort(mv.from_date) + " – " + formatSeenShort(mv.to_date),
        source: mv.source_last,
      });
    });

    const heads = (featured.length ? featured : items.slice().sort((a, b) => (b.date || "").localeCompare(a.date || ""))).slice(0, 6);
    const ig = [].concat(insta.hashtags || [], insta.accounts || []);

    const failBits = failed.map((f) => f.name + (f.error ? " (" + f.error + ")" : "")).join(", ");

    root.innerHTML = `
      <div class="hero-grid">
        <article class="hero-cell">
          <p class="hero-kicker">Mais buzz · 7 dias</p>
          <p class="hero-num">${sm && sm.total != null ? NUM.format(sm.total) : "—"}</p>
          <p class="hero-label">Omega Speedmaster</p>
          <p class="hero-src">X · 7 dias · ${escapeHtml(shortXAsOf(xAsOf))}</p>
        </article>
        <article class="hero-cell">
          <p class="hero-kicker">Pico do dia</p>
          <p class="hero-num">${spikeDay ? NUM.format(spikeDay.count) : "—"}</p>
          <p class="hero-label">Speedmaster, 19 nov${spikeDay && spikeDay.partial ? " · dia parcial" : ""}</p>
          <p class="hero-src">X · 19 nov, até 22:07 Lisbon</p>
        </article>
        <article class="hero-cell">
          <p class="hero-kicker">${combo ? escapeHtml(combo.label) : "Buzz e preço"}</p>
          <p class="hero-num">${pepsiMove && pepsiMove.change_pct != null ? pct(pepsiMove.change_pct) : "—"}</p>
          <p class="hero-label">Rolex GMT Pepsi</p>
          <p class="hero-src">${pepsiMove ? `<a href="${pepsiMove.source_last}" target="_blank" rel="noopener noreferrer">WatchCharts ${formatSeenShort(pepsiMove.from_date)} – ${formatSeenShort(pepsiMove.to_date)}</a>` : ""}${pepsiQ && pepsiQ.total != null ? " · X " + NUM.format(pepsiQ.total) + " posts · 7d" : ""}</p>
        </article>
        <article class="hero-cell">
          <p class="hero-kicker">Titulares</p>
          <p class="hero-num">${NUM.format(items.length)}</p>
          <p class="hero-label">na janela do feed</p>
          <p class="hero-src">RSS · 6 de 8 feeds · 19 nov 2026</p>
        </article>
      </div>

      <div class="trends-block">
        <div class="trends-head">
          <h2>Buzz no X</h2>
          ${barRows.length > 10 ? `<button type="button" class="rank-toggle" id="buzz-toggle">${buzzShowAll ? "Top 10" : "Ver todos (" + NUM.format(barRows.length) + ")"}</button>` : ""}
        </div>
        <ul class="buzz-bars">${(buzzShowAll ? barRows : barRows.slice(0, 10)).map((r) => {
          const capped = r.outlier && r.total > capAt;
          const width = capped ? 100 : Math.max(2, Math.round((r.total / capAt) * 100));
          const thumb = r.thumb && PHOTOS[r.thumb]
            ? `<img src="${photoPath(r.thumb)}" alt="" width="64" height="64">`
            : `<span class="buzz-mono">${escapeHtml(r.label.charAt(0))}</span>`;
          const mark = capped ? `<span class="buzz-cap">barra limitada · pico 19 nov</span>` : "";
          return `<li class="${capped ? "is-outlier" : ""}">
            <span class="buzz-thumb">${thumb}</span>
            <span class="buzz-main">
              <span class="buzz-head"><span class="buzz-name">${escapeHtml(r.label)}</span><span class="buzz-n">${NUM.format(r.total)}</span></span>
              <span class="buzz-track">${capped ? `<span class="buzz-fill cap" style="width:${width}%"></span><span class="buzz-break" aria-hidden="true"></span>` : `<span class="buzz-fill" style="width:${width}%"></span>`}</span>
              ${mark}
            </span>
            ${sparklineSVG(r.daily)}
          </li>`;
        }).join("")}</ul>
      </div>

      <div class="trends-block">
        <h2>Titulares</h2>
        <ul class="headline-grid">${heads.map((h) => {
          const img = h.image
            ? `<img src="${h.image}" alt="" width="700" height="400" loading="lazy" decoding="async" referrerpolicy="no-referrer">`
            : (h.image_url ? `<img src="${h.image_url}" alt="" width="700" height="400" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : `<span class="hl-ph"></span>`);
          const chips = (h.matched_brands || []).map((b) => `<span class="chip buzz">${escapeHtml(b)}</span>`).join("");
          const credit = h.image_credit || h.source;
          return `<li>
            <a href="${h.url}" target="_blank" rel="noopener noreferrer">
              <span class="hl-img">${img}</span>
              <span class="hl-copy">
                <span class="hl-meta">${escapeHtml(h.source)}${h.date ? " · " + formatSeenShort(h.date) : ""}</span>
                <span class="hl-title">${escapeHtml(h.title)}</span>
                ${chips ? `<span class="chip-row">${chips}</span>` : ""}
              </span>
            </a>
          </li>`;
        }).join("")}</ul>
      </div>

      ${scatterPts.length ? `<div class="trends-block">
        <h2>Buzz × preço <span class="info-icon" tabindex="0" title="Só modelos com posts X de 7 dias e variação de mercado no histórico. Eixo X: família ou referência, conforme a consulta. Clique abre a ficha.">ⓘ</span></h2>
        <div class="scatter-wrap"><canvas id="trend-scatter"></canvas></div>
      </div>` : ""}

      <div class="trends-block ig-block">
        <h2>Instagram</h2>
        <ul class="ig-chips">${ig.map((x) => `<li><a href="${x.url}" target="_blank" rel="noopener noreferrer">${escapeHtml(x.label)}</a></li>`).join("")}</ul>
      </div>

      <details class="como">
        <summary>Como medimos</summary>
        <div class="como-body">
          <p>Revistas: ${NUM.format(items.length)} itens nos RSS obtidos a 19 nov 2026 (Hodinkee, Fratello, Monochrome, Revolution, Revolution México/LATAM, Time+Tide). As janelas de 30 e 90 dias referem-se a essa recolha, não a um arquivo. Falharam: ${escapeHtml(failBits || "—")}.</p>
          <p>X: totais de 7 dias da API get_posts_counts_recent, ${escapeHtml(xAsOf)}. Os dias 12 e 19 nov são parciais. Consultas ruidosas (Omega isolado; Dark Side of the Moon sem Omega; Moonwatch genérico; Sprite com sobreposição de referência) ficam de fora das barras. A barra do Speedmaster está limitada à largura do 2.º lugar (Datejust, ${dj && dj.total != null ? NUM.format(dj.total) : "—"}) para o resto permanecer legível; o número à direita é o total real. A amostra de pesquisa de 30 dias, quando existe, está limitada a 25 posts e não é um total.</p>
          <p>Pico Speedmaster: ${spikeDay ? NUM.format(spikeDay.count) : "—"} posts a 19 nov (balde parcial até ~22:07). O total de 7 dias (${sm && sm.total != null ? NUM.format(sm.total) : "—"}) é quase só esse dia.</p>
          <p>Buzz ↑ e preço ↑ no Pepsi: mercado WatchCharts ${pepsiMove ? money(pepsiMove.from_eur) + " (" + formatSeenShort(pepsiMove.from_date) + ") → " + money(pepsiMove.to_eur) + " (" + formatSeenShort(pepsiMove.to_date) + ", " + pct(pepsiMove.change_pct) + ")" : "—"}; X ${pepsiQ && pepsiQ.total != null ? NUM.format(pepsiQ.total) : "—"} posts em 7 dias. Só assinalamos quando as duas fontes existem.</p>
          <p>Imagens dos titulares: og:image ou media do RSS, carregadas directamente do site de cada revista (não copiadas), creditadas e com ligação ao artigo. Instagram é só uma ligação, sem recolha de publicações.</p>
        </div>
      </details>
    `;
    renderTrendScatter(scatterPts);
    const buzzToggle = document.getElementById("buzz-toggle");
    if (buzzToggle) {
      buzzToggle.addEventListener("click", () => {
        buzzShowAll = !buzzShowAll;
        renderTrends();
      });
    }
  }

  function renderFooter() {
    const updated = formatSeen(DATA.updated);
    const updatedLine = document.getElementById("updated-line");
    if (updatedLine) updatedLine.textContent = "Atualizado " + updated;
    const creditItems = CREDITS.map((c) => {
      const src = c.source_page
        ? `<a href="${c.source_page}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.source || "fonte")}</a>`
        : escapeHtml(c.source || "");
      return `<li>${escapeHtml(c.model)} — ${escapeHtml(c.credit)} · ${escapeHtml(c.licence)} · ${src}</li>`;
    }).join("");
    const creditBlock = CREDITS.length
      ? `<div class="credits">
        <h2>Créditos das imagens</h2>
        <ul>${creditItems}</ul>
      </div>`
      : "";
    const failedBits = ((TRENDS && TRENDS.feeds_failed) || [])
      .map((f) => f.name + (f.error ? " (" + f.error + ")" : "")).join(", ");
    const ig = (SOCIAL && SOCIAL.instagram && SOCIAL.instagram.note) || "";
    document.getElementById("foot").innerHTML = `
      <div class="foot-main">
        <p class="foot-note">Dados ${escapeHtml(updated)}, Europe/Lisbon. Não é aconselhamento financeiro.</p>
        <details class="fontes">
          <summary>Fontes e método</summary>
          <ul>
            <li>Mercado e procura: WatchCharts (data junto a cada valor).</li>
            <li>Retalho e ofertas: AD em Portugal e dealers europeus com ficha exacta.</li>
            <li>Histórico: Wayback Machine + WatchCharts.</li>
            <li>Tendências: RSS públicos + contagens X de 7 dias (API)${failedBits ? ". Falharam: " + escapeHtml(failedBits) : ""}.</li>
            <li>Instagram: ${escapeHtml(ig || "só ligação, sem recolha")}.</li>
            <li>Oportunidades: anúncios exactos ≤ mercado − 5 %, ou ≤ PVP PT + 5 % em modelos a prémio — só com mercado confirmado por pelo menos um anúncio no intervalo ±15 % (preço pedido em EUR, sem custo de importação). Lista vazia se nenhum cumprir.</li>
            <li>Anúncios Chrono24 com página própria (recolhidos no browser) mostram preço, tipo de vendedor (particular ou dealer) e país. As ligações de pesquisa Chrono24 continuam a ser pesquisas, sem preço.</li>
            <li>Importação estimada: 1,23 × (preço + 150,80 €).</li>
          </ul>
          ${creditBlock}
        </details>
      </div>
      <div class="foot-meta">
        <p>Edição 01 · G Watch Radar</p>
        <p>Porto</p>
      </div>`;
  }

  function renderOutliers() {
    const root = document.getElementById("outliers");
    if (!root) return;
    const by = {};
    (HISTORY.snapshots || []).forEach((p) => {
      if (p.market_eur == null || !p.ref) return;
      (by[p.ref] || (by[p.ref] = [])).push(p);
    });
    const movers = [];
    Object.keys(by).forEach((ref) => {
      const pts = by[ref].slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
      if (pts.length < 2) return;
      const a = pts[0], b = pts[pts.length - 1];
      if (!a.market_eur) return;
      const chg = ((b.market_eur - a.market_eur) / a.market_eur) * 100;
      const w = DATA.watches.find((x) => x.ref === ref);
      movers.push({
        ref,
        brand: w ? w.brand : "",
        model: w ? w.model : ref,
        pct: chg,
        from: a,
        to: b,
        n: pts.length,
      });
    });
    const up = movers.filter((m) => m.pct > 0).sort((a, b) => b.pct - a.pct).slice(0, 4);
    const down = movers.filter((m) => m.pct < 0).sort((a, b) => a.pct - b.pct).slice(0, 4);
    if (!up.length && !down.length) {
      root.hidden = true;
      root.innerHTML = "";
      return;
    }
    function item(m, dir) {
      const srcUrl = m.to.source_url || (m.to.source && m.to.source.url) || "";
      const period = formatSeenShort(m.from.as_of || m.from.date) + " – " + formatSeenShort(m.to.as_of || m.to.date);
      const src = srcUrl
        ? `<a href="${srcUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(m.to.source || "WatchCharts")}</a>`
        : escapeHtml(m.to.source || "WatchCharts");
      const thin = m.n < 3 ? `<span class="thin">série curta</span>` : "";
      return `<li>
        <div>
          <p class="omodel">${escapeHtml(m.brand)} ${escapeHtml(m.model)}</p>
          <p class="ometa">${escapeHtml(period)} · ${src}${thin}</p>
        </div>
        <span class="opct ${dir}">${pct(m.pct)}</span>
      </li>`;
    }
    root.hidden = false;
    root.innerHTML = `
      <div class="outliers-head">
        <h2 class="chart-title">Outliers <span class="info-icon" tabindex="0" title="Variação entre o primeiro e o último ponto de mercado com fonte. Sem interpolação. Série curta: só dois pontos.">ⓘ</span></h2>
      </div>
      <div class="outliers-grid">
        <div class="outliers-col">
          <h3>A subir</h3>
          <ul>${up.length ? up.map((m) => item(m, "up")).join("") : "<li><p class=\"ometa\">Sem subidas com período sourced.</p></li>"}</ul>
        </div>
        <div class="outliers-col">
          <h3>A descer</h3>
          <ul>${down.length ? down.map((m) => item(m, "down")).join("") : "<li><p class=\"ometa\">Sem descidas com período sourced.</p></li>"}</ul>
        </div>
      </div>`;
  }

  function fillBrandFilter() {
    const sel = document.getElementById("f-brand");
    const brands = [...new Set(DATA.watches.map((w) => w.brand))];
    brands.forEach((b) => {
      const o = document.createElement("option");
      o.value = b;
      o.textContent = b;
      sel.appendChild(o);
    });
  }

  function onGridClick(ev) {
    const stop = ev.target.closest("[data-stop]");
    if (stop) return;
    const more = ev.target.closest("[data-open]");
    if (more) {
      ev.preventDefault();
      openDrawer(more.getAttribute("data-open"));
      return;
    }
    const card = ev.target.closest(".card");
    if (card) openDrawer(card.getAttribute("data-ref"));
  }

  function onGridKey(ev) {
    if (ev.key !== "Enter" && ev.key !== " ") return;
    const card = ev.target.closest(".card");
    if (!card || ev.target !== card) return;
    ev.preventDefault();
    openDrawer(card.getAttribute("data-ref"));
  }

  async function init() {
    const [wRes, iRes, cRes, hRes, tRes, sRes, dRes, lRes] = await Promise.all([
      fetch("data/watches.json"),
      fetch("data/indices.json"),
      fetch("img/credits.json"),
      fetch("data/history.json"),
      fetch("data/trends.json"),
      fetch("data/social.json"),
      fetch("data/deals.json"),
      fetch("data/listings_history.json"),
    ]);
    if (!wRes.ok || !iRes.ok) throw new Error("Falha a ler os dados.");
    DATA = await wRes.json();
    INDEX = await iRes.json();
    if (hRes.ok) HISTORY = await hRes.json();
    if (tRes.ok) TRENDS = await tRes.json();
    if (sRes.ok) SOCIAL = await sRes.json();
    if (dRes.ok) DEALS = await dRes.json();
    if (lRes && lRes.ok) LISTINGS_HISTORY = await lRes.json();
    if (cRes.ok) {
      const cred = await cRes.json();
      CREDITS = cred.images || [];
      CREDITS.forEach((c) => { if (c.ref) PHOTOS[c.ref] = true; });
    }
    fillBrandFilter();
    fillSizeFilter();
    applyURL();
    renderDeals();
    renderTrends();
    renderGrid();
    renderOutliers();
    document.getElementById("filters").addEventListener("change", () => {
      renderGrid();
      syncNav();
    });
    const sort = document.getElementById("f-sort");
    if (sort) sort.addEventListener("change", renderGrid);
    const search = document.getElementById("f-search");
    if (search) search.addEventListener("input", renderGrid);
    document.getElementById("grid").addEventListener("click", onGridClick);
    document.getElementById("grid").addEventListener("keydown", onGridKey);
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const filtersForm = document.getElementById("filters");
      if (filtersForm && filtersForm.classList.contains("open")) {
        closeFilters();
        return;
      }
      const r = routeFromLocation();
      if (r.view === "pdp") closeDrawer();
    });
    const filtersToggle = document.getElementById("filters-toggle");
    const filtersForm = document.getElementById("filters");
    const filterScrim = document.getElementById("filter-scrim");
    function closeFilters() {
      if (!filtersForm) return;
      filtersForm.classList.remove("open");
      if (filtersToggle) filtersToggle.setAttribute("aria-expanded", "false");
      if (filterScrim) filterScrim.hidden = true;
    }
    function openFilters() {
      if (!filtersForm) return;
      filtersForm.classList.add("open");
      if (filtersToggle) filtersToggle.setAttribute("aria-expanded", "true");
      if (filterScrim) filterScrim.hidden = false;
    }
    if (filtersToggle && filtersForm) {
      filtersToggle.addEventListener("click", () => {
        if (filtersForm.classList.contains("open")) closeFilters();
        else openFilters();
      });
    }
    if (filterScrim) filterScrim.addEventListener("click", closeFilters);
    const filtersClose = document.getElementById("filters-close");
    if (filtersClose) filtersClose.addEventListener("click", closeFilters);
    const clearBtn = document.getElementById("filters-clear");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        ["f-brand", "f-gender", "f-size", "f-price", "f-signal", "f-bracelet", "f-sort", "f-search"].forEach((id) => {
          const el = document.getElementById(id);
          if (!el) return;
          el.value = id === "f-sort" ? "brand" : "";
        });
        renderGrid();
        syncNav();
        closeFilters();
      });
    }
    const rankToggle = document.getElementById("rank-toggle");
    if (rankToggle) {
      rankToggle.addEventListener("click", () => {
        rankShowAll = !rankShowAll;
        renderRankChart();
      });
    }
    function syncNav() {
      /* showView updates active nav when called; also refresh on filter change */
      const r = routeFromLocation();
      if (r.view === "listing") showView("listing");
    }
    const nav = document.getElementById("cat-nav");
    const navToggle = document.getElementById("nav-toggle");
    if (navToggle && nav) {
      navToggle.addEventListener("click", () => {
        const open = nav.classList.toggle("open");
        navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }
    function onFilterNav(ev) {
      const a = ev.target.closest("[data-filter]");
      if (!a) return;
      ev.preventDefault();
      const key = a.getAttribute("data-filter");
      const val = a.getAttribute("data-value") || "";
      const el = document.getElementById("f-" + key);
      if (el) el.value = (el.value === val ? "" : val);
      if (nav) nav.classList.remove("open");
      history.pushState(null, "", location.pathname + location.search + "#/");
      showView("listing");
      renderGrid();
    }
    if (nav) nav.addEventListener("click", onFilterNav);
    document.body.addEventListener("click", (ev) => {
      const crumb = ev.target.closest(".crumb [data-filter]");
      if (crumb) onFilterNav(ev);
    });
    window.addEventListener("hashchange", applyRoute);
    window.addEventListener("popstate", applyRoute);
    chartDefaults();
    renderCharts();
    renderFooter();
    applyRoute();
    const params = new URLSearchParams(location.search);
    const imgs = params.get("shot") === "mercado"
      ? []
      : Array.from(document.querySelectorAll(".illu img"));
    await Promise.all(imgs.map(function (img) {
      return img.decode ? img.decode().catch(function () {}) : Promise.resolve();
    }));
  }

  init().catch((err) => {
    document.getElementById("grid").innerHTML =
      `<p class="empty-grid">Não foi possível carregar os dados.</p>`;
    console.error(err);
  });
})();
