/* Kit Hoxydre : comportements des composants. Aucun suivi, aucun appel externe. Sans ce fichier,
   le site reste lisible (menu déplié, une photo, formulaire en une page). */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const icon = (d) => {
    const box = document.createElement("span");
    box.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
    return box.firstChild;
  };
  const iconButton = (label, d) => {
    const b = el("button", { type: "button" }, icon(d));
    b.setAttribute("aria-label", label);
    return b;
  };
  const arrows = (before, after) => {
    const list = [iconButton(before, "M15 5l-7 7 7 7"), iconButton(after, "M9 5l7 7-7 7")];
    return { box: el("div", { className: "fleches" }, ...list), list };
  };
  const closeButton = () => {
    const b = iconButton("Fermer", "M5 5l14 14M19 5L5 19");
    b.className = "fermer";
    return b;
  };

  /* Menu replié sur téléphone */
  const header = $(".site-header");
  const nav = header && $("nav", header);
  /* Rubriques de la carte : collées juste sous l'en-tête, quelle que soit sa hauteur */
  if (header && $(".carte-nav")) {
    const fit = () => document.documentElement.style.setProperty("--sous-menu", `${header.offsetHeight - 1}px`);
    new ResizeObserver(fit).observe(header); // il change de hauteur quand le menu se replie
  }
  if (nav) {
    const b = el("button", { type: "button", className: "menu-bouton", textContent: "Menu" });
    const open = (on) => {
      header.classList.toggle("ouvert", on);
      b.setAttribute("aria-expanded", String(on));
    };
    b.onclick = () => open(!header.classList.contains("ouvert"));
    nav.before(b);
    nav.addEventListener("click", (e) => e.target.closest("a") && open(false));
    header.classList.add("replie");
    open(false);
  }

  /* Éclat qui traverse le logo */
  $$(".reflet").forEach((box) => {
    const img = $("img", box);
    if (!img) return;
    box.style.setProperty("--masque", `url("${img.src}")`);
    box.classList.add("pret");
  });

  /* Scène d'ouverture « à nettoyer » : <section class="scene" data-scene="essuie">. Le visiteur
     fait le travail du métier : il essuie la vitre, et chaque lieu nettoyé dit son nom et mène à sa
     page. Une consigne l'explique ; sans geste, la raclette passe seule. */
  $$('.scene[data-scene="essuie"]').forEach((scene) => {
    const places = $$(".lieux > li", scene);
    if (!places.length || calm) return;
    const canvas = el("canvas");
    const g = canvas.getContext("2d", { willReadFrequently: true });
    const touch = matchMedia("(pointer: coarse)").matches;
    const hint = el("p", { className: "consigne" });
    const tool = el("span", { className: "raclette" });
    const next = el("button", { type: "button", className: "suivant", textContent: "Nettoyer le lieu suivant" });
    [canvas, tool].forEach((x) => x.setAttribute("aria-hidden", "true"));
    hint.setAttribute("role", "status");
    scene.classList.add("vivante");
    scene.append(canvas, hint, tool, next);
    let current = 0, run = 0, last = null, clean = true, idle = 0, moves = 0, width = 0;
    const photo = () => $("img", places[current]);
    const size = () => Math.max(90, canvas.width * (touch ? 0.3 : 0.15));
    const mist = () => {
      const img = photo();
      const w = (canvas.width = width = scene.clientWidth), h = (canvas.height = scene.clientHeight);
      const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const iw = img.naturalWidth * k, ih = img.naturalHeight * k;
      const small = el("canvas", { width: Math.ceil(w / 22), height: Math.ceil(h / 22) });
      small.getContext("2d").drawImage(img, (w - iw) / 44, (h - ih) / 44, iw / 22, ih / 22);
      g.globalCompositeOperation = "source-over";
      g.imageSmoothingQuality = "high";
      g.drawImage(small, 0, 0, w, h);
      g.fillStyle = "rgba(232,238,238,.62)";
      g.fillRect(0, 0, w, h);
      /* gouttes : on reconnaît une vitre, pas une photo floue */
      for (let i = 0; i < w * h / 5200; i++) {
        const x = Math.random() * w, y = Math.random() * h, r = 0.8 + Math.random() ** 3 * 5;
        g.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.4})`;
        g.beginPath();
        g.ellipse(x, y, r, r * 1.25, 0, 0, 7);
        g.fill();
        g.fillStyle = "rgba(20,34,38,.16)";
        g.fillRect(x - r * 0.4, y + r * 0.8, r * 0.8, r * 0.4);
      }
      g.globalCompositeOperation = "destination-out";
      g.lineCap = "butt";
    };
    const stroke = (x, y, wide) => {
      const [a, b] = last || [x - 1, y];
      for (const [k, alpha] of [[1, 0.35], [0.9, 1]]) {
        g.globalAlpha = alpha;
        g.lineWidth = wide * k;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(a, b);
        g.lineTo(x, y);
        g.stroke();
      }
      g.globalAlpha = 1;
      last = [x, y];
    };
    const wiped = () => {
      try { g.getImageData(0, 0, 1, 1); } catch { return 0; } /* page ouverte depuis un dossier */
      let seen = 0, open = 0;
      /* le panneau cache une partie de la vitre : compter seulement ce que le visiteur peut essuyer */
      const box = scene.getBoundingClientRect(), panel = $(".enseigne-scene", scene)?.getBoundingClientRect();
      for (let y = 0.1; y < 1; y += 0.16)
        for (let x = 0.05; x < 1; x += 0.09) {
          const px = canvas.width * x, py = canvas.height * y, cx = box.left + px, cy = box.top + py;
          if (panel && cx > panel.left && cx < panel.right && cy > panel.top && cy < panel.bottom) continue;
          seen++;
          if (g.getImageData(px, py, 1, 1).data[3] < 40) open++;
        }
      return seen ? open / seen : 0;
    };
    const done = () => {
      clean = true;
      run++;
      clearTimeout(idle);
      g.clearRect(0, 0, canvas.width, canvas.height);
      scene.classList.add("propre");
      hint.textContent = "";
    };
    const squeegee = (ms) => {
      const mine = ++run, w = canvas.width, h = canvas.height, rows = 3, band = h / rows;
      let start = 0, row = -1;
      const frame = (t) => {
        if (mine !== run) return;
        start ||= t;
        const k = Math.min((t - start) / ms, 0.9999), r = Math.floor(k * rows), u = k * rows - r;
        if (r !== row) { row = r; last = null; }
        const x = r % 2 ? w * 1.1 - u * w * 1.2 : u * w * 1.2 - w * 0.1;
        stroke(x, band * (r + 0.5), band * 1.25);
        tool.style.transform = `translate(${x}px, ${band * (r + 0.5)}px)`;
        if (k < 0.9999) requestAnimationFrame(frame);
        else done();
      };
      scene.classList.add("geste");
      requestAnimationFrame(frame);
    };
    const show = async (n) => {
      current = n % places.length;
      const mine = ++run, img = photo();
      await img.decode().catch(() => {});
      if (mine !== run || !img.naturalWidth) return;
      places.forEach((p, i) => p.classList.toggle("ici", i === current));
      scene.classList.remove("propre", "geste");
      mist();
      clean = false;
      moves = 0;
      last = null;
      hint.textContent = touch ? "Passez le doigt pour nettoyer la vitre" : "Passez la souris pour nettoyer la vitre";
      clearTimeout(idle);
      idle = setTimeout(() => !clean && squeegee(2200), 6500);
    };
    scene.addEventListener("pointermove", (e) => {
      const r = scene.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (clean) return;
      scene.classList.add("geste");
      tool.style.transform = `translate(${x}px, ${y}px)`;
      run++;
      stroke(x, y, size());
      clearTimeout(idle);
      idle = setTimeout(() => !clean && squeegee(1500), 2600);
      if (++moves % 12 === 0 && wiped() > 0.55) squeegee(900);
    }, { passive: true });
    scene.addEventListener("pointerleave", () => (last = null));
    next.onclick = () => show(current + 1);
    if (places.length < 2) next.remove();
    addEventListener("resize", () => {
      if (scene.clientWidth === width) return;
      if (clean) { canvas.width = width = scene.clientWidth; canvas.height = scene.clientHeight; }
      else show(current);
    });
    show(0);
  });

  /* Photos du premier écran. data-essuie : la photo arrive embuée, un coup de raclette la découvre,
     et le visiteur peut l'essuyer lui-même. Une photo remplace l'autre par le même geste. */
  $$(".vue").forEach((box) => {
    const photos = $$("img", box);
    if (!photos.length) return;
    const wipes = box.hasAttribute("data-essuie") && !calm;
    const canvas = el("canvas");
    const g = canvas.getContext("2d");
    let current = 0, run = 0, last = null, width = 0;
    if (wipes) {
      canvas.setAttribute("aria-hidden", "true");
      photos.at(-1).after(canvas);
    }
    const mist = () => {
      const img = photos[current];
      const w = (canvas.width = width = box.clientWidth), h = (canvas.height = box.clientHeight);
      const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const [px, py] = getComputedStyle(img).objectPosition.split(" ").map((v) => parseFloat(v) / 100);
      const iw = img.naturalWidth * k, ih = img.naturalHeight * k;
      const small = el("canvas", { width: Math.ceil(w / 14), height: Math.ceil(h / 14) });
      small.getContext("2d").drawImage(img, ((w - iw) * px) / 14, ((h - ih) * py) / 14, iw / 14, ih / 14);
      g.globalCompositeOperation = "source-over";
      g.imageSmoothingQuality = "high";
      g.drawImage(small, 0, 0, w, h);
      g.fillStyle = "rgba(246,250,248,.55)";
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "destination-out";
      g.lineCap = "round";
    };
    const stroke = (x, y, size) => {
      const [a, b] = last || [x, y];
      for (const [k, alpha] of [[1, 0.25], [0.82, 0.5], [0.64, 1]]) {
        g.globalAlpha = alpha;
        g.lineWidth = size * k;
        g.beginPath();
        g.moveTo(a, b);
        g.lineTo(x + 0.1, y);
        g.stroke();
      }
      g.globalAlpha = 1;
      last = [x, y];
    };
    const squeegee = () => {
      const mine = ++run, w = canvas.width, h = canvas.height, size = h * 0.84;
      let start = 0, back = false;
      last = null;
      const frame = (t) => {
        if (mine !== run) return;
        start ||= t;
        const k = Math.min((t - start) / 2400, 1), second = k >= 0.5, u = second ? k * 2 - 1 : k * 2;
        const ease = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2, x = -size + ease * (w + 2 * size);
        if (second && !back) { back = true; last = null; }
        stroke(second ? w - x : x, h * (second ? 0.74 : 0.27) + Math.sin(ease * 5) * h * 0.05, size);
        if (k < 1) requestAnimationFrame(frame);
        else { last = null; g.clearRect(0, 0, w, h); }
      };
      requestAnimationFrame(frame);
    };
    const show = async (n, delay = 350) => {
      current = (n + photos.length) % photos.length;
      const mine = ++run, img = photos[current];
      await img.decode().catch(() => {});
      if (mine !== run) return;
      if (wipes && img.naturalWidth) mist();
      photos.forEach((p, i) => {
        p.classList.toggle("vu", i === current);
        p.classList.toggle("passe", i !== current);
      });
      if (wipes) setTimeout(() => mine === run && squeegee(), delay);
    };
    if (photos.length > 1) {
      const { box: nodes, list } = arrows("Photo précédente", "Photo suivante");
      const timer = calm ? 0 : setInterval(() => {
        if (document.hidden) return;
        show(current + 1);
        if (current === 0) clearInterval(timer); // un seul tour, puis plus rien ne bouge seul
      }, 7500);
      list.forEach((b, i) => (b.onclick = () => { clearInterval(timer); show(current + (i ? 1 : -1)); }));
      box.append(nodes);
    }
    if (wipes) {
      canvas.addEventListener("pointermove", (e) => {
        const r = canvas.getBoundingClientRect();
        stroke(e.clientX - r.left, e.clientY - r.top, Math.max(80, canvas.width * 0.14));
      });
      canvas.addEventListener("pointerleave", () => (last = null));
      addEventListener("resize", () => width && box.clientWidth !== width && show(current));
      show(0, 800);
    }
  });

  /* Avant / après : un curseur natif (souris, doigt, clavier). Sans script : les deux photos côte à côte. */
  $$(".avant-apres").forEach((box) => {
    if ($$("figure", box).length !== 2) return;
    const range = el("input", { type: "range", min: 0, max: 100, value: 50 });
    range.setAttribute("aria-label", "Comparer avant et après");
    const handle = el("span", { className: "poignee" }, icon("M9 7l-5 5 5 5M15 7l5 5-5 5"));
    handle.setAttribute("aria-hidden", "true");
    range.addEventListener("input", () => box.style.setProperty("--p", `${range.value}%`));
    box.append(range, handle);
    box.classList.add("pret");
  });

  /* Effet « mots » : la phrase s'allume au défilement (style.css) ; le texte reste une vraie phrase */
  $$('[data-effet="mots"] h2').forEach((h) => {
    const words = h.textContent.trim().split(/\s+/);
    h.replaceChildren(...words.flatMap((w, i) => {
      const span = el("span", { className: "mot", textContent: w });
      span.style.setProperty("--k", (i / Math.max(words.length - 1, 1)).toFixed(3));
      return i ? [" ", span] : [span];
    }));
  });

  /* Effet « fluide » : un seul repère glisse de ligne en ligne, à la souris comme au clavier */
  $$('[data-effet="fluide"] :is(.rows, .questions, .tableau)').forEach((list) => {
    const rows = $$(":scope > li, :scope > details, tbody tr", list);
    list.classList.add("fluide");
    const at = (e) => {
      const row = rows.find((r) => r.contains(e.target));
      if (!row) return;
      const top = row.getBoundingClientRect().top - list.getBoundingClientRect().top - list.clientTop;
      list.style.setProperty("--y", `${top}px`);
      list.style.setProperty("--h", `${row.offsetHeight}px`);
      if (!list.classList.contains("actif")) {
        list.classList.remove("suit"); /* première apparition : sur place, sans traverser la liste */
        list.offsetHeight;
        list.classList.add("actif");
      } else list.classList.add("suit");
    };
    const off = () => list.classList.remove("actif");
    list.addEventListener("pointerover", (e) => e.pointerType === "mouse" && at(e));
    list.addEventListener("pointerleave", off);
    list.addEventListener("focusin", at);
    list.addEventListener("focusout", off);
  });

  /* Filtres par type de client, tirés de data-pour="Bureaux, Commerce" */
  const filterBar = (items, done) => {
    const names = (i) => (i.dataset.pour || "").split(",").map((x) => x.trim()).filter(Boolean);
    const groups = [...new Set(items.flatMap(names))];
    const filters = el("div", { className: "filtres" });
    if (groups.length < 2) return filters;
    filters.setAttribute("role", "group");
    filters.setAttribute("aria-label", "Vous êtes");
    ["Tout voir", ...groups].forEach((name, n) => {
      const b = el("button", { type: "button", textContent: name });
      b.setAttribute("aria-pressed", String(!n));
      b.onclick = () => {
        $$("button", filters).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        items.forEach((i) => (i.hidden = n > 0 && !names(i).includes(name)));
        done(!n);
      };
      filters.append(b);
    });
    return filters;
  };

  /* Mur d'offres filtrable */
  $$(".mur").forEach((wall) => {
    const bar = filterBar($$(":scope > li", wall), (all) => wall.classList.toggle("filtre", !all));
    if (bar.children.length) wall.before(el("div", { className: "rail-tete" }, bar));
  });

  /* Un plat se regarde : au survol, sa photo prend la colonne de gauche ; au toucher, il s'ouvre en
     grand avec son histoire, et on passe au suivant. */
  const speak = (word, lang) => {
    const b = el("button", { type: "button", className: "ecouter", textContent: "Écouter" });
    const voice = () => speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang));
    const ready = () => (b.hidden = !voice());
    b.setAttribute("aria-label", `Écouter : ${word}`);
    b.onclick = () => {
      const said = new SpeechSynthesisUtterance(word);
      Object.assign(said, { voice: voice(), lang: voice().lang, rate: 0.85 });
      speechSynthesis.cancel();
      speechSynthesis.speak(said);
    };
    ready();
    speechSynthesis.addEventListener?.("voiceschanged", ready);
    return b;
  };
  const dishSheets = (menu, dishes, extra = () => "") => {
    const photo = (d) => $("figure img", d);
    $$(".rubrique", menu).forEach((group) => {
      const shown = $$(".plats > li", group).filter(photo);
      if (shown.filter((d) => !d.classList.contains("vedette")).length < 2) return;
      const stage = el("div", { className: "plat-vue" });
      stage.setAttribute("aria-hidden", "true");
      const show = (d) => {
        if (stage.dataset.plat === $(".nom", d).textContent) return;
        stage.dataset.plat = $(".nom", d).textContent;
        const img = el("img", { src: photo(d).currentSrc || photo(d).src, alt: "" });
        const old = [...stage.children];
        stage.append(img);
        if (calm) return old.forEach((x) => x.remove());
        img.animate([{ opacity: 0, transform: "scale(1.12)" }, { opacity: 1, transform: "none" }], { duration: 520, easing: "cubic-bezier(.2,.7,.2,1)" })
          .finished.then(() => old.forEach((x) => x.remove()), () => {});
      };
      $(".tete", group).append(stage);
      group.classList.add("vivante");
      show(shown.find((d) => !d.classList.contains("vedette")));
      shown.forEach((d) => ["pointerenter", "focusin"].forEach((e) => d.addEventListener(e, () => show(d))));
    });

    const rich = dishes.filter((d) => photo(d) || $("div > p:not(.plat):not(.vo)", d));
    if (!rich.length) return;
    const view = el("div", { className: "plat-image" }), words = el("div", { className: "texte" });
    const close = closeButton();
    const { box, list: [before, after] } = arrows("Plat précédent", "Plat suivant");
    const sheet = el("dialog", { className: "fiche plat-fiche" }, close, view, el("div", { className: "cote" }, words, box));
    document.body.append(sheet);
    let at = 0;
    const fill = (d) => {
      at = rich.indexOf(d);
      const name = $(".nom", d).textContent, own = $(".vo", d), img = photo(d);
      view.classList.toggle("sans-photo", !img);
      view.replaceChildren(img ? el("img", { src: img.currentSrc || img.src, alt: img.alt }) : el("span", { textContent: own?.textContent || name }));
      sheet.classList.toggle("bref", !$("div > p:not(.plat):not(.vo)", d));
      if (!img) view.firstChild.setAttribute("aria-hidden", "true");
      sheet.setAttribute("aria-label", name);
      const foreign = own && el("div", { className: "mot" }, own.cloneNode(true));
      if (foreign && own.lang && "speechSynthesis" in window) foreign.append(speak(own.textContent, own.lang));
      const cost = $(".prix", d);
      words.replaceChildren(...[
        el("h2", { textContent: name }), foreign,
        ...$$("div > p:not(.plat):not(.vo), .signes", d).map((x) => x.cloneNode(true)),
        el("p", { className: "bas" }, cost ? cost.cloneNode(true) : "", extra(d)),
      ].filter(Boolean));
    };
    // La photo est prête avant que la fiche ne s'ouvre : rien n'apparaît en deux temps.
    const ready = (img) => img && Promise.race([img.decode().catch(() => {}), new Promise((ok) => setTimeout(ok, 300))]);
    const seen = () => rich.filter((d) => !d.hidden || d === rich[at]);
    const beside = (way) => { const list = seen(); return list[(list.indexOf(rich[at]) + way + list.length) % list.length]; };
    const ease = "cubic-bezier(.2,.8,.2,1)";
    let leaving = null, turn = 0;
    const open = async (d) => {
      if (sheet.open && !leaving) return;
      leaving?.cancel();
      const mine = ++turn;
      fill(d);
      await ready($("img", view));
      if (mine !== turn) return;
      if (!sheet.open) sheet.showModal();
      [-1, 1].forEach((way) => { const next = photo(beside(way)); if (next) new Image().src = next.currentSrc || next.src; });
      if (calm) return;
      // La fiche grandit depuis le plat touché, opaque tout de suite : la page ne se voit pas à travers.
      const from = d.getBoundingClientRect(), to = sheet.getBoundingClientRect();
      sheet.style.transformOrigin = `${from.left + from.width / 2 - to.left}px ${from.top + from.height / 2 - to.top}px`;
      sheet.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 60 });
      sheet.animate([{ transform: "scale(.86)" }, { transform: "none" }], { duration: 420, easing: ease });
      sheet.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, pseudoElement: "::backdrop" });
      view.firstChild.animate([{ transform: "scale(1.14)" }, { transform: "none" }], { duration: 900, easing: ease });
      [...words.children].forEach((x, i) => x.animate([{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }],
        { duration: 420, delay: 120 + i * 55, easing: ease, fill: "backwards" }));
    };
    const shut = () => {
      if (calm || leaving) return leaving || sheet.close();
      sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, pseudoElement: "::backdrop", fill: "forwards" }).finished
        .then((a) => a.cancel(), () => {});
      leaving = sheet.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.95)" }], { duration: 170, easing: "ease-in", fill: "forwards" });
      leaving.finished.then((a) => { sheet.close(); a.cancel(); }, () => {}).finally(() => (leaving = null));
    };
    const step = async (way) => {
      const mine = ++turn;
      fill(beside(way));
      await ready($("img", view));
      if (mine === turn && !calm) view.firstChild.animate([{ opacity: 0, transform: `translateX(${way * 8}%)` }, { opacity: 1, transform: "none" }], { duration: 380, easing: "cubic-bezier(.2,.7,.2,1)" });
    };
    before.onclick = () => step(-1);
    after.onclick = () => step(1);
    box.hidden = rich.length < 2;
    close.onclick = shut;
    sheet.addEventListener("click", (e) => e.target === sheet && shut());
    sheet.addEventListener("cancel", (e) => { e.preventDefault(); shut(); });
    sheet.addEventListener("keydown", (e) => {
      const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (way) { e.preventDefault(); step(way); }
    });
    rich.forEach((d) => {
      const name = $(".nom", d);
      const b = el("button", { type: "button", className: "ouvre", textContent: name.textContent });
      b.setAttribute("aria-haspopup", "dialog");
      b.onclick = () => open(d);
      name.replaceChildren(b);
      d.classList.add("ouvrable");
    });
  };

  /* Carte : filtres tirés des signes, et « Votre choix ». Le visiteur prépare sa table, voit le total
     et appelle avec sa liste. Rien n'est commandé ni envoyé. */
  $$(".carte").forEach((menu) => {
    const dishes = $$(".plats > li", menu);
    const groups = $$(".rubrique", menu);
    const tools = el("div", { className: "carte-outils" });
    const filters = filterBar(dishes, () =>
      groups.forEach((g) => (g.hidden = $$(".plats > li", g).every((d) => d.hidden))));
    filters.setAttribute("aria-label", "Envie de");
    const priced = dishes.filter((d) => d.dataset.prix);
    const pick = "choix" in menu.dataset && priced.length >= 4;
    if (pick) tools.append(el("p", { textContent: "Touchez + pour préparer votre table et voir le total. Rien n’est commandé." }));
    if (filters.children.length) tools.append(filters);
    if (tools.children.length) menu.before(tools);
    if (!pick) return dishSheets(menu, dishes);

    const euros = (v) => `${v.toFixed(2).replace(".", ",").replace(",00", "")}\u00a0€`;
    const key = `choix:${location.pathname}`;
    const counts = new Map();
    let people = 2;
    try {
      const old = JSON.parse(sessionStorage.getItem(key) || "{}");
      priced.forEach((d) => {
        const n = Number(old.plats?.[$(".nom", d).textContent]);
        if (n > 0 && n < 100) counts.set(d, Math.floor(n));
      });
      if (old.personnes >= 1 && old.personnes <= 30) people = Math.floor(old.personnes);
    } catch { /* stockage bloqué ou illisible */ }

    const stepper = (name, step) => {
      const less = iconButton(`Retirer : ${name}`, "M5 12h14");
      const more = iconButton(`Ajouter : ${name}`, "M12 5v14M5 12h14");
      const out = el("output");
      more.className = "plus";
      less.onclick = () => step(-1);
      more.onclick = () => step(1);
      const show = (n, min = 0) => {
        out.textContent = n;
        less.hidden = n <= min;
        out.hidden = !min && !n;
        more.toggleAttribute("data-pris", n > min);
      };
      return { box: el("span", { className: "pas" }, less, out, more), show, more };
    };

    const phone = $('a[href^="tel:"]');
    const call = () => phone && el("a", { className: "btn", href: phone.href, textContent: "Appeler" });
    const summary = el("p");
    summary.setAttribute("role", "status");
    const see = el("button", { type: "button", className: "btn", textContent: "Voir la liste" });
    const bar = el("div", { className: "choix-barre" }, summary, see);
    menu.append(bar);

    const list = el("ul"), total = el("p", { className: "total" }), share = el("p", { className: "note" });
    const heading = el("h2", { textContent: "Votre choix", id: "votre-choix" });
    const guests = stepper("une personne", (way) => { people = Math.min(30, Math.max(1, people + way)); draw(); });
    const close = closeButton();
    const panel = el("dialog", { className: "fiche choix-table" }, close, el("div", { className: "texte" },
      heading, list, el("div", { className: "ligne" }, el("span", { textContent: "Nombre de personnes" }), guests.box),
      total, share, ...[call()].filter(Boolean)));
    panel.setAttribute("aria-labelledby", heading.id);
    document.body.append(panel);
    close.onclick = () => panel.close();
    panel.addEventListener("click", (e) => e.target === panel && panel.close());
    see.onclick = () => { panel.showModal(); panel.scrollTop = 0; };

    const change = (d, way) => {
      const n = Math.max(0, (counts.get(d) || 0) + way);
      if (n) counts.set(d, n); else counts.delete(d);
      draw();
    };
    const lines = new Map(priced.map((d) => {
      const name = $(".nom", d).textContent;
      const here = stepper(name, (way) => { change(d, way); if (!counts.has(d)) here.more.focus(); });
      const there = stepper(name, (way) => { change(d, way); if (!counts.has(d)) close.focus(); });
      const cost = $(".prix", d);
      const box = el("span", { className: "prix-ligne" });
      cost.replaceWith(box);
      box.append(cost, here.box);
      return [d, { here, there, row: el("li", {}, el("span", { textContent: name }), there.box) }];
    }));
    const opened = new Map();
    const draw = () => {
      const chosen = priced.filter((d) => counts.has(d));
      const count = chosen.reduce((n, d) => n + counts.get(d), 0);
      const sum = chosen.reduce((n, d) => n + counts.get(d) * Number(d.dataset.prix), 0);
      lines.forEach(({ here, there, row }, d) => {
        const n = counts.get(d) || 0;
        here.show(n);
        there.show(n);
        if (n && !row.isConnected) list.insertBefore(row, chosen.slice(chosen.indexOf(d) + 1).map((x) => lines.get(x).row).find((x) => x.isConnected) || null);
        if (!n) row.remove();
      });
      opened.forEach((s, d) => s.show(counts.get(d) || 0));
      guests.show(people, 1);
      summary.textContent = count ? `Votre choix (${count}) : ${euros(sum)}` : "";
      total.textContent = `Total : ${euros(sum)}`;
      share.textContent = `Soit environ ${euros(sum / people)} par personne. Prix indicatifs, rien n’est commandé : gardez cette liste sous les yeux pour appeler.`;
      bar.hidden = !count;
      document.body.classList.toggle("choix-en-cours", count > 0);
      if (!count && panel.open) panel.close();
      try {
        sessionStorage.setItem(key, JSON.stringify({
          personnes: people, plats: Object.fromEntries(chosen.map((d) => [$(".nom", d).textContent, counts.get(d)])),
        }));
      } catch { /* stockage bloqué */ }
    };
    dishSheets(menu, dishes, (d) => {
      if (!lines.has(d)) return "";
      if (!opened.has(d)) opened.set(d, stepper($(".nom", d).textContent, (way) => change(d, way)));
      opened.get(d).show(counts.get(d) || 0);
      return opened.get(d).box;
    });
    draw();
  });

  /* Objets vivants : data-geste="secoue | suit | tourne" sur un élément d'une scène. L'objet penche
     vers la souris. Sous le curseur, « secoue » tourne sur lui-même et se lève tant qu'on y reste. Il pèse son poids (ressort),
     puis la boucle s'arrête. Propriétés rotate/translate : le transform de la scène reste intact. */
  if (!calm) $$("[data-geste]").forEach((o) => {
    const kind = o.dataset.geste, zone = o.closest("section") || o;
    const inside = kind === "secoue" ? $$("img, [data-saute]", o) : [];
    const s = { r: 0, vr: 0, y: 0, vy: 0, x: 0, vx: 0, tr: 0, tx: 0, ty: 0, j: 0, vj: 0 };
    const size = () => o.offsetWidth || o.getBoundingClientRect().width;
    let running = false, over = false, last = 0;
    const lift = (on) => { over = on; if (kind === "secoue") { s.tr = on ? -30 : 0; s.ty = on ? -size() * 0.02 : 0; } };
    const frame = (now) => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
      last = now;
      const pull = (p, v, to, k, c) => { s[v] += (-k * (s[p] - to) - c * s[v]) * dt; s[p] += s[v] * dt; };
      pull("r", "vr", s.tr, 70, 8);
      pull("y", "vy", s.ty, 120, 9);
      pull("x", "vx", s.tx, 120, 12);
      pull("j", "vj", 0, 150, 8);
      o.style.rotate = `${s.r.toFixed(2)}deg`;
      // Une scène centre souvent l'objet avec transform: translate(-50%, -50%) : on compense, il tourne sur place.
      const { e, f } = new DOMMatrix(getComputedStyle(o).transform), a = (s.r * Math.PI) / 180;
      const x = s.x + e - e * Math.cos(a) + f * Math.sin(a), y = s.y + f - e * Math.sin(a) - f * Math.cos(a);
      o.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      inside.forEach((i) => {
        i.style.translate = `0 ${(-s.j * 0.6).toFixed(1)}%`;
        i.style.scale = (1 + Math.abs(s.j) * 0.008).toFixed(3);
        i.style.rotate = `${(s.j * 0.5).toFixed(2)}deg`;
      });
      const busy = Math.abs(s.vr) + Math.abs(s.vy) + Math.abs(s.vx) + Math.abs(s.vj) > 0.4 || Math.abs(s.r - s.tr) > 0.05;
      if (busy) requestAnimationFrame(frame); else { running = false; o.classList.remove("vif"); }
    };
    const wake = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
    const toss = (force = 1) => {
      if (kind === "suit") return;
      s.vr += (kind === "tourne" ? 420 : -60) * force;
      if (kind === "secoue") { s.vy -= Math.min(260, size() * 0.8) * force; s.vj += 260 * force; }
      o.classList.add("vif");
      wake();
    };
    const hit = (e) => {
      // Un disque autour du centre, un peu plus large une fois dessus : l'objet qui tourne ne tremble pas au bord.
      const b = o.getBoundingClientRect();
      return Math.hypot(e.clientX - (b.left + b.right) / 2, e.clientY - (b.top + b.bottom) / 2) < size() * (over ? 0.62 : 0.52);
    };
    zone.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const b = zone.getBoundingClientRect();
      const dx = (e.clientX - b.left) / b.width - 0.5, dy = (e.clientY - b.top) / b.height - 0.5;
      const reach = Math.min(40, size() * 0.06);
      s.tx = dx * reach * (kind === "suit" ? 2 : 1);
      const now = hit(e);
      if (now && !over) toss();
      lift(now);
      if (kind !== "secoue") s.ty = dy * reach;
      else if (!now) s.tr = dx * 9;
      wake();
    });
    zone.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse") return;
      lift(false);
      s.tr = s.tx = s.ty = 0;
      wake();
    });
    // Au doigt : elle se lève, reste un instant, et se repose.
    const swing = (force) => { toss(force); if (over || kind !== "secoue") return; lift(true); setTimeout(() => { lift(false); wake(); }, 750); };
    zone.addEventListener("pointerdown", (e) => { if (hit(e)) e.pointerType === "mouse" ? toss(1.2) : swing(1); });
    // Sans souris, l'objet bouge une fois en arrivant : on comprend qu'on peut le toucher.
    if (matchMedia("(hover: none)").matches) new IntersectionObserver((entries, me) => {
      if (entries.some((e) => e.isIntersecting)) { me.disconnect(); setTimeout(() => swing(0.8), 1100); }
    }, { threshold: 0.6 }).observe(o);
  });

  /* Offre qui défile : flèches, et filtres tirés de data-pour="Bureaux, Commerce" */
  $$(".rail").forEach((rail) => {
    const items = $$(":scope > li", rail);
    const { box, list: [before, after] } = arrows("Précédent", "Suivant");
    const limits = () => {
      before.disabled = rail.scrollLeft < 8;
      after.disabled = rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 8;
      box.hidden = before.disabled && after.disabled;
      box.style.visibility = box.hidden ? "hidden" : "";
    };
    const move = (way) => {
      const step = items.find((i) => !i.hidden).offsetWidth + 24;
      const count = Math.max(1, Math.floor(rail.clientWidth / step) - 1);
      rail.scrollBy({ left: way * step * count, behavior: calm ? "auto" : "smooth" });
    };
    before.onclick = () => move(-1);
    after.onclick = () => move(1);
    const filters = filterBar(items, () => { rail.scrollLeft = 0; limits(); });
    rail.before(el("div", { className: "rail-tete" }, filters, box));
    rail.addEventListener("scroll", limits, { passive: true });
    addEventListener("resize", limits);
    limits();
  });

  /* Fiches ouvertes sur place */
  $$("dialog.fiche:not(:has(> .fermer))").forEach((d) => {
    const b = closeButton();
    b.onclick = () => d.close();
    d.prepend(b);
    d.addEventListener("click", (e) => (e.target === d || e.target.closest("a[href]")) && d.close());
    $$(`a[href="#${d.id}"]`).forEach((a) =>
      a.addEventListener("click", (e) => { e.preventDefault(); d.showModal(); d.scrollTop = 0; }));
  });

  /* Actualités : data-montre="3" */
  $$(".actus[data-montre]").forEach((list) => {
    const rest = $$("li", list).slice(Number(list.dataset.montre) || 3);
    if (!rest.length) return;
    const label = `Voir les ${list.children.length} articles`;
    const b = el("button", { type: "button", className: "btn", textContent: label });
    const show = (on) => {
      rest.forEach((x) => (x.hidden = !on));
      b.textContent = on ? "Voir moins" : label;
      b.setAttribute("aria-expanded", String(on));
    };
    b.onclick = () => show(rest[0].hidden);
    show(false);
    list.after(b);
  });

  /* Formulaires. data-envoi="__API_URL__/api/contact" : envoi réel ; sinon démonstration, dite telle
     quelle. Les champs autres que nom et e-mail sont réunis dans le message. */
  const digits = (v) => v.replace(/\D/g, "");
  const status = (form) => {
    let p = $(".form-etat", form);
    if (!p) {
      p = el("p", { className: "form-etat" });
      p.setAttribute("role", "status");
      form.append(p);
    }
    return p;
  };
  const payload = (form) => {
    const out = { name: "", email: "", telephone: "", website: "" }, lines = new Map();
    let free = "";
    for (const [key, raw] of new FormData(form)) {
      const value = typeof raw === "string" ? raw.trim() : raw.name;
      if (!value) continue;
      if (key === "message") { free = value; continue; }
      if (key in out) { out[key] = value; if (key !== "telephone") continue; }
      lines.set(key, [...(lines.get(key) || []), value]);
    }
    const label = (k) => k.charAt(0).toUpperCase() + k.slice(1).replace(/[-_]/g, " ");
    out.message = [...[...lines].map(([k, v]) => `${label(k)} : ${v.join(", ")}`), free].filter(Boolean).join("\n");
    out.name ||= "Demande de rappel";
    return out;
  };
  const send = async (form) => {
    const say = status(form), url = form.dataset.envoi, button = $(".btn", form);
    if (!url) { say.textContent = "Démonstration : rien n'est envoyé."; return; }
    button.disabled = true;
    say.textContent = "Envoi en cours.";
    try {
      const r = await fetch(url, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload(form)),
      });
      if (!r.ok) throw new Error(String(r.status));
      form.reset();
      form.dispatchEvent(new Event("envoye"));
      say.textContent = form.dataset.merci || "Votre demande est bien envoyée.";
    } catch {
      say.textContent = "L'envoi n'a pas marché. Réessayez, ou appelez-nous.";
    }
    button.disabled = false;
  };
  $$('input[type="tel"]').forEach((i) => i.addEventListener("change", () => {
    if (/^0\d{9}$/.test(digits(i.value))) i.value = digits(i.value).replace(/(\d{2})(?=\d)/g, "$1 ");
  }));
  $$("form.form, form.form-rappel").forEach((form) => {
    if (form.classList.contains("etapes")) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const tel = $('input[type="tel"]', form);
      if (form.classList.contains("form-rappel") && !/^(0\d{9}|33\d{9})$/.test(digits(tel.value))) {
        status(form).textContent = "Entrez un numéro à 10 chiffres.";
        tel.focus();
        return;
      }
      send(form);
    });
  });

  /* Demande en plusieurs étapes */
  $$("form.etapes").forEach((form) => {
    const steps = $$(":scope > fieldset", form);
    const final = $('button[type="submit"]', form) || el("button", { type: "submit", className: "btn", textContent: "Envoyer" });
    const label = final.textContent;
    const list = el("ol", { className: "progres" }, ...steps.map((s) =>
      el("li", { textContent: s.dataset.etape || $("legend", s)?.textContent || "" })));
    const back = el("button", { type: "button", className: "btn-ghost", textContent: "Retour" });
    form.noValidate = true;
    form.prepend(list);
    form.append(el("div", { className: "form-bas" }, back, final));
    const say = status(form);
    let step = 0;
    const go = (n, moved = true) => {
      step = n;
      steps.forEach((s, i) => (s.hidden = i !== n));
      [...list.children].forEach((li, i) => {
        li.classList.toggle("fait", i < n);
        if (i === n) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
      });
      back.hidden = !n;
      final.textContent = n === steps.length - 1 ? label : "Continuer";
      say.textContent = "";
      if (moved && form.getBoundingClientRect().top < 70) {
        scrollTo({ top: scrollY + form.getBoundingClientRect().top - 90, behavior: calm ? "auto" : "smooth" });
      }
    };
    back.onclick = () => go(step - 1);
    form.addEventListener("envoye", () => go(0));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const wrong = $$("input, select, textarea", steps[step]).find((i) => !i.checkValidity());
      if (wrong) { wrong.reportValidity(); return; }
      const choice = $(".choix[data-requis]", steps[step]);
      if (choice && !$(":checked", choice)) { say.textContent = "Choisissez au moins une ligne."; return; }
      if (step < steps.length - 1) go(step + 1); else send(form);
    });
    go(0, false);
  });

  /* Rappel discret : proposé une fois par visite sur ordinateur, à la demande sur téléphone.
     Il s'efface dès qu'un formulaire, le premier écran ou le pied de page est à l'écran. */
  const card = $(".rappel-discret");
  if (card) {
    const button = el("button", { type: "button", className: "btn rappel-bouton", textContent: card.dataset.bouton || "Être rappelé" });
    const close = closeButton(), busy = new Set();
    let seen = false, asked = false;
    try { seen = Boolean(sessionStorage.getItem("rappel")); } catch { /* stockage bloqué */ }
    const show = (on, byUser = false) => {
      asked = on && byUser;
      card.hidden = !on;
      button.hidden = on || busy.size > 0;
      if (byUser) $("input", card)?.focus({ preventScroll: true });
    };
    const done = () => {
      seen = true;
      try { sessionStorage.setItem("rappel", "1"); } catch { /* stockage bloqué */ }
      show(false);
    };
    card.prepend(close);
    card.after(button);
    close.onclick = done;
    button.onclick = () => show(true, true);
    $$('a[href="#rappel-discret"]').forEach((a) =>
      a.addEventListener("click", (e) => { e.preventDefault(); show(true, true); }));
    addEventListener("keydown", (e) => e.key === "Escape" && !card.hidden && done());
    show(false);
    const watch = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? busy.add(e.target) : busy.delete(e.target)));
      if (!card.hidden) { if (busy.size && !asked) show(false); } else button.hidden = busy.size > 0;
    }, { rootMargin: "0px 0px -12% 0px" });
    $$(".scene, .hero-vue, .hero-photo, .hero-split, .hero-type, .page-head, .form, .rappel, .site-footer").forEach((x) => watch.observe(x));
    const start = scrollY;
    addEventListener("scroll", () => {
      if (seen || busy.size || innerWidth < 900 || scrollY - start < innerHeight * 1.6) return;
      seen = true;
      show(true);
    }, { passive: true });
  }
})();
