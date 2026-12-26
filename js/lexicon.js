// Word list page: renders lexicon/<list>.json and links each word to the
// dialogues where it appears (matched by dictionary form).

(function () {
  var root = document.getElementById("app");

  function fail(msg) {
    root.replaceChildren(h("div", { class: "wrap" },
      h("a", { href: "./#words", class: "eyebrow" }, "← Intermediate Polish"),
      h("p", null, msg)));
  }

  var GENDER = { m: "masc.", f: "fem.", n: "neut.", pl: "plural" };
  var wanted = new URLSearchParams(location.search).get("list");

  Promise.all([getJson("lexicon/index.json"), getJson("lessons/index.json")])
    .then(function (r) {
      var lists = r[0].lists, units = r[1].units;
      var meta = lists.filter(function (l) { return l.id === wanted; })[0] || lists[0];
      if (!meta) throw new Error("no list");
      var entries = [];
      units.forEach(function (u) { u.lessons.forEach(function (l) { entries.push(l); }); });
      return Promise.all([
        getJson("lexicon/" + meta.id + ".json"),
        Promise.all(entries.map(function (l) { return getJson("lessons/" + l.id + ".json"); }))
      ]).then(function (r2) { render(meta, lists, r2[0], r2[1]); });
    })
    .catch(function () { fail("Could not load this word list."); });

  // lemma → [{ lesson, id, form }]
  function lemmaIndex(lessons) {
    var idx = {};
    lessons.forEach(function (lesson) {
      Object.keys(lesson.words).forEach(function (id) {
        var key = String(lesson.words[id].lemma || "").toLowerCase();
        (idx[key] = idx[key] || []).push({ lesson: lesson, id: id, form: lesson.words[id].form });
      });
    });
    return idx;
  }

  function block(b) {
    if (b.type === "h") return h("h2", { class: "g-h" }, b.text);
    if (b.type === "p") return h("p", { class: "g-p" }, rich(b.text));
    return null;
  }

  function entry(it, idx) {
    var hits = idx[it.pl.toLowerCase()] || [];
    return h("li", { class: "lx-entry" },
      h("div", { class: "lx-top" },
        h("span", { class: "lx-word", lang: "pl" }, it.pl),
        h("span", { class: "lx-g" }, GENDER[it.g] || it.g)),
      h("p", { class: "lx-en" }, it.en),
      h("p", { class: "lx-forms" }, rich(it.forms)),
      it.phrase ? h("p", { class: "lx-phrase" },
        h("span", { lang: "pl" }, it.phrase.pl), " ",
        h("span", { class: "lx-phrase-en" }, it.phrase.en)) : null,
      it.note ? h("p", { class: "lx-note" }, rich(it.note)) : null,
      hits.length ? h("p", { class: "lx-links" }, "In the dialogues: ",
        hits.map(function (x, i) {
          return [i ? ", " : "",
            h("a", { href: "lesson.html?id=" + encodeURIComponent(x.lesson.id) + "&w=" + encodeURIComponent(x.id), lang: "pl" }, x.form)];
        })) : null);
  }

  function render(meta, lists, page, lessons) {
    document.title = page.title + " · Word lists · Intermediate Polish";
    var idx = lemmaIndex(lessons);
    var others = lists.filter(function (l) { return l.id !== meta.id; });
    var count = page.groups.reduce(function (n, g) { return n + g.items.length; }, 0);
    root.replaceChildren(h("div", { class: "wrap" },
      h("header", { class: "titles" },
        h("a", { href: "./#words", class: "eyebrow" }, "← Intermediate Polish · Word lists"),
        h("h1", null, page.title),
        h("p", { class: "sub", lang: "pl" }, page.titlePl + " · " + count + " words")),
      h("article", { class: "card g-article" }, page.intro.map(block)),
      h("nav", { class: "lx-jump", "aria-label": "Sections" },
        page.groups.map(function (g, i) { return h("a", { class: "chip-link", href: "#g" + i }, g.title); })),
      page.groups.map(function (g, i) {
        return h("section", { class: "lx-group", id: "g" + i },
          h("h2", { class: "lx-h" }, g.title, " ", h("span", { class: "lx-h-pl", lang: "pl" }, g.titlePl)),
          h("ul", { class: "lx-grid" }, g.items.map(function (it) { return entry(it, idx); })));
      }),
      others.length ? h("nav", { class: "g-others", "aria-label": "Other word lists" },
        h("div", { class: "eyebrow" }, "More word lists"),
        h("div", { class: "chips" }, others.map(function (l) {
          return h("a", { class: "chip-link", href: "lexicon.html?list=" + l.id }, l.title);
        }))) : null,
      siteFooter()));
    if (location.hash) {
      var el = document.getElementById(location.hash.slice(1));
      if (el) el.scrollIntoView();
    }
  }
})();
