"use strict";

const test = require("node:test");
const assert = require("node:assert");
const { scanSource } = require("../skills/unslop-anything/scripts/detect.js");

const linesFor = (rule, src, file) => scanSource(src, file, { kind: "web" }).filter((f) => f.rule === rule).map((f) => f.line);

test("tracked-caps-label flags text typed in capitals with tracking, not sentence case, display sizes or table heads", () => {
  assert.deepStrictEqual(linesFor("tracked-caps-label", '<p class="text-[11px] tracking-[0.14em] text-gray-500">NAVIGATION</p>\n', "a.html"), [1]);
  assert.deepStrictEqual(linesFor("tracked-caps-label", '<p className="text-xs tracking-widest">\n  BUILT ON\n</p>\n', "a.tsx"), [1]);
  assert.deepStrictEqual(linesFor("tracked-caps-label", '<p class="text-xs tracking-widest">\u{1F4B0} PAID THIS MONTH</p>\n', "a.html"), [1]);
  assert.deepStrictEqual(linesFor("tracked-caps-label", '<p class="text-xs tracking-widest">Navigation</p>\n', "a.html"), []);
  assert.deepStrictEqual(linesFor("tracked-caps-label", '<h1 class="text-5xl tracking-wide">LAUNCH</h1>\n', "a.html"), []);
  assert.deepStrictEqual(linesFor("tracked-caps-label", '<p class="text-[22px] tracking-wide">LAUNCH</p>\n', "a.html"), []);
  assert.deepStrictEqual(linesFor("tracked-caps-label", '<th class="text-xs tracking-wider">NAME</th>\n', "a.html"), []);
  assert.deepStrictEqual(linesFor("tracked-caps-label", '<p class="text-xs tracking-[0.02em]">NAVIGATION</p>\n', "a.html"), []);
  assert.deepStrictEqual(linesFor("tracked-caps-label", '<p class="text-xs tracking-widest">OK</p>\n', "a.html"), []);
  assert.deepStrictEqual(linesFor("tracked-caps-label", '<p class="text-xs tracking-widest">{label}</p>\n', "a.tsx"), []);
});

test("hover-no-focus flags a control styled on hover in a file with no focus style", () => {
  assert.deepStrictEqual(linesFor("hover-no-focus", ".btn:hover { background: #222; }\n", "a.css"), [1]);
  assert.deepStrictEqual(linesFor("hover-no-focus", "<style>\n.x { color: red }\na:hover { color: #222 }\n</style>\n", "a.vue"), [3]);
  assert.deepStrictEqual(linesFor("hover-no-focus", ".btn:hover { background: #222; }\n.btn:focus-visible { outline: 2px solid #222; }\n", "a.css"), []);
  assert.deepStrictEqual(linesFor("hover-no-focus", ".nav-link:hover { color: #222 }\n:focus { outline-offset: 2px }\n", "a.css"), []);
  assert.deepStrictEqual(linesFor("hover-no-focus", ".btn:hover { transform: scale(0.98); }\n", "a.css"), []);
  assert.deepStrictEqual(linesFor("hover-no-focus", ".title:hover { color: #222; }\n", "a.css"), []);
  assert.deepStrictEqual(linesFor("hover-no-focus", 'const css = ".btn:hover { color: red }";\n', "a.tsx"), []);
});

test("accent-word reads an underlined word in a heading", () => {
  const rulesFor = (src) => scanSource(src, "Hero.tsx", { kind: "web" }).map((f) => f.rule);
  assert.deepStrictEqual(rulesFor("<h1>Our <u>fast</u> platform</h1>\n"), ["accent-word"]);
  // A plain heading, and a note outside the heading, stay quiet.
  assert.deepStrictEqual(rulesFor("<h1>Our fast platform</h1>\n"), []);
  assert.deepStrictEqual(rulesFor("<p>See <u>note</u>.</p>\n"), []);
});

test("accent-word flags one colored, italic or highlighted phrase inside a heading", () => {
  assert.deepStrictEqual(linesFor("accent-word", '<h1>Ship invoices <span class="text-indigo-600">faster</span></h1>\n', "a.html"), [1]);
  assert.deepStrictEqual(linesFor("accent-word", "<h2>Built for <em>busy</em> teams</h2>\n", "a.html"), [1]);
  assert.deepStrictEqual(linesFor("accent-word", '<h1 className="text-5xl">\n  Plan <mark>less</mark> today\n</h1>\n', "a.tsx"), [2]);
  assert.deepStrictEqual(linesFor("accent-word", '<h1>Good <span style="color: #e11d48">bread</span> daily</h1>\n', "a.html"), [1]);
  assert.deepStrictEqual(linesFor("accent-word", '<h1><span class="text-indigo-600">The whole heading</span></h1>\n', "a.html"), []);
  assert.deepStrictEqual(linesFor("accent-word", '<h1>Ship <span class="bg-clip-text text-transparent bg-gradient-to-r from-sky-500 to-teal-500">faster</span></h1>\n', "a.html"), []);
  assert.deepStrictEqual(linesFor("accent-word", '<h1>Orders <span class="sr-only">for today</span></h1>\n', "a.html"), []);
  assert.deepStrictEqual(linesFor("accent-word", '<h1>Favorites <i class="fa fa-star"></i></h1>\n', "a.html"), []);
  assert.deepStrictEqual(linesFor("accent-word", '<h1>Total <span class="tabular-nums">$9</span></h1>\n', "a.html"), []);
  assert.deepStrictEqual(linesFor("accent-word", '<h4>Ship <span class="text-indigo-600">faster</span></h4>\n', "a.html"), []);
});

test("template-punctuation flags meta joined by middle dots and arrows glued to a label", () => {
  assert.deepStrictEqual(linesFor("template-punctuation", '<p class="meta">Design · Engineering · Product</p>\n', "a.html"), [1]);
  assert.deepStrictEqual(linesFor("template-punctuation", "<p>5 min &middot; 70k reads &middot; Tuesday</p>\n", "a.html"), [1]);
  assert.deepStrictEqual(linesFor("template-punctuation", '<a href="/docs">Read the docs →</a>\n', "a.html"), [1]);
  assert.deepStrictEqual(linesFor("template-punctuation", '<Button onClick={go}>\n  Get started →\n</Button>\n', "a.tsx"), [2]);
  assert.deepStrictEqual(linesFor("template-punctuation", 'const cta = "Get started →";\n', "a.ts"), [1]);
  assert.deepStrictEqual(linesFor("template-punctuation", "<p>By Ana · 5 min read</p>\n", "a.html"), []);
  assert.deepStrictEqual(linesFor("template-punctuation", "<p>Lisbon → Porto in three hours</p>\n", "a.html"), []);
  assert.deepStrictEqual(linesFor("template-punctuation", '<input type="password" value="••••">\n', "a.html"), []);
});

test("placeholder-content reads the random avatar services", () => {
  const rulesFor = (src) => scanSource(src, "Team.tsx", { kind: "web" }).map((f) => f.rule);
  assert.deepStrictEqual(rulesFor('<img src="https://avatar.iran.liara.run/public" alt="" />\n'), ["placeholder-content"]);
  assert.deepStrictEqual(rulesFor('<img src="https://ui-avatars.com/api/?name=A" alt="" />\n'), ["placeholder-content"]);
  assert.deepStrictEqual(rulesFor('<img src="https://api.dicebear.com/7.x/avataaars/svg" alt="" />\n'), ["placeholder-content"]);
  assert.deepStrictEqual(rulesFor('<img src="https://fakeimg.pl/600x400" alt="" />\n'), ["placeholder-content"]);
  assert.deepStrictEqual(rulesFor('<img src="https://lorempixel.com/600/400" alt="" />\n'), ["placeholder-content"]);
  assert.deepStrictEqual(rulesFor('<img src="https://placeimg.com/600/400" alt="" />\n'), ["placeholder-content"]);
  assert.deepStrictEqual(rulesFor('<img src="https://placehold.it/600x400" alt="" />\n'), ["placeholder-content"]);
  assert.deepStrictEqual(rulesFor('<img src="https://source.unsplash.com/600x400" alt="" />\n'), ["placeholder-content"]);
  assert.deepStrictEqual(rulesFor('<img src="https://placecage.com/600/400" alt="" />\n'), ["placeholder-content"]);
  assert.deepStrictEqual(rulesFor('<img src="https://stevensegallery.com/600/400" alt="" />\n'), ["placeholder-content"]);
  assert.deepStrictEqual(rulesFor('<img src="https://generated.photos/face/1" alt="" />\n'), ["placeholder-content"]);
  assert.deepStrictEqual(rulesFor('<img src="https://fakestoreapi.com/img/1.jpg" alt="" />\n'), ["placeholder-content"]);
  // A real photo stays quiet.
  assert.deepStrictEqual(rulesFor('<img src="/team/ada.jpg" alt="Ada" />\n'), []);
});

test("placeholder-content flags stock faces, placeholder images and placeholder names, not input placeholders", () => {
  assert.deepStrictEqual(linesFor("placeholder-content", '<img src="https://i.pravatar.cc/150?img=12" alt="Sarah">\n', "a.html"), [1]);
  assert.deepStrictEqual(linesFor("placeholder-content", 'const avatar = "https://randomuser.me/api/portraits/men/32.jpg";\n', "a.ts"), [1]);
  assert.deepStrictEqual(linesFor("placeholder-content", "<p>Lorem ipsum dolor sit amet.</p>\n", "a.html"), [1]);
  assert.deepStrictEqual(linesFor("placeholder-content", 'Text("Signed in as John Doe")\n', "a.swift"), [1]);
  assert.deepStrictEqual(linesFor("placeholder-content", "<p>Sarah Chen, CTO at Acme Inc.</p>\n", "a.html"), [1]);
  assert.deepStrictEqual(linesFor("placeholder-content", "<p>Revenue $123,456</p>\n", "a.html"), [1]);
  assert.deepStrictEqual(linesFor("placeholder-content", '<input placeholder="John Doe">\n', "a.html"), []);
  assert.deepStrictEqual(linesFor("placeholder-content", '<TextField placeholder={"Jane Doe"} />\n', "a.tsx"), []);
  assert.deepStrictEqual(linesFor("placeholder-content", '<p data-name="Acme">Acme</p>\n', "a.html"), []);
  assert.deepStrictEqual(linesFor("placeholder-content", "<p>Revenue $123,4567</p>\n", "a.html"), []);
});

test("hidden-at-rest reads AOS's two-class pair", () => {
  const rulesFor = (src) => scanSource(src, "a.css", { kind: "web" }).map((f) => f.rule);
  assert.deepStrictEqual(rulesFor(".aos-init { opacity: 0; }\n.aos-animate { opacity: 1; }\n"), ["hidden-at-rest"]);
  // The hide class alone, with nothing that reveals it, stays quiet.
  assert.deepStrictEqual(rulesFor(".aos-init { opacity: 0; }\n"), []);
  // GSAP's data attribute and class spellings are the same pair.
  assert.deepStrictEqual(rulesFor("[data-gsap] { opacity: 0; }\n[data-gsap].gsap-in { opacity: 1; }\n"), ["hidden-at-rest"]);
  assert.deepStrictEqual(rulesFor(".gsap-fade { opacity: 0; }\n.gsap-fade.is-in { opacity: 1; }\n"), ["hidden-at-rest"]);
});

test("hidden-at-rest flags a reveal class that only a script makes visible", () => {
  const shown = ".reveal { opacity: 0; transform: translateY(16px); }\n.reveal.is-visible { opacity: 1; transform: none; }\n";
  assert.deepStrictEqual(linesFor("hidden-at-rest", shown, "a.css"), [1]);
  assert.deepStrictEqual(linesFor("hidden-at-rest", ".fade-up { opacity: 0 }\n.in-view .fade-up { opacity: 1 }\n", "a.css"), [1]);
  assert.deepStrictEqual(linesFor("hidden-at-rest", `<style>\n${shown}</style>\n`, "a.html"), [2]);
  assert.deepStrictEqual(linesFor("hidden-at-rest", ".js .reveal { opacity: 0 }\n.js .reveal.is-visible { opacity: 1 }\n", "a.css"), []);
  assert.deepStrictEqual(linesFor("hidden-at-rest", `${shown}@starting-style { .reveal { opacity: 0 } }\n`, "a.css"), []);
  assert.deepStrictEqual(linesFor("hidden-at-rest", ".reveal { opacity: 0 }\n", "a.css"), []);
  assert.deepStrictEqual(linesFor("hidden-at-rest", ".reveal { opacity: 0; animation: in 1s forwards }\n.reveal.is-visible { opacity: 1 }\n", "a.css"), []);
  assert.deepStrictEqual(linesFor("hidden-at-rest", ".fade-enter-from { opacity: 0 }\n.fade-enter-from.x { opacity: 1 }\n", "a.css"), []);
  assert.deepStrictEqual(linesFor("hidden-at-rest", ".icon { visibility: hidden }\n[aria-selected='true'] .icon { visibility: visible }\n", "a.css"), []);
  assert.deepStrictEqual(linesFor("hidden-at-rest", ".menu-panel { opacity: 0 }\n.menu-panel.open { opacity: 1 }\n", "a.css"), []);
});

test("animate-layout reads inset, gap and grid-template transitions", () => {
  const rulesFor = (src) => scanSource(src, "Panel.tsx", { kind: "web" }).map((f) => f.rule);
  assert.deepStrictEqual(rulesFor('<div className="transition-[inset]" />\n'), ["animate-layout"]);
  assert.deepStrictEqual(rulesFor('<div className="transition-[gap]" />\n'), ["animate-layout"]);
  assert.deepStrictEqual(rulesFor('<div className="transition-[grid-template-rows]" />\n'), ["animate-layout"]);
  // Colour and transform are the fix, not the tell.
  assert.deepStrictEqual(rulesFor('<div className="transition-[color]" />\n'), []);
  assert.deepStrictEqual(rulesFor('<div className="transition-transform" />\n'), []);
});

test("animate-layout flags transitions and keyframes on width, height, position and spacing", () => {
  assert.deepStrictEqual(linesFor("animate-layout", ".panel { transition: width 300ms ease; }\n", "a.css"), [1]);
  assert.deepStrictEqual(linesFor("animate-layout", ".drawer { transition-property: left; }\n", "a.css"), [1]);
  assert.deepStrictEqual(linesFor("animate-layout", ".a { transition: opacity .2s, margin-top .2s; }\n", "a.css"), [1]);
  assert.deepStrictEqual(linesFor("animate-layout", '<div className="transition-[height] duration-200" />\n', "a.tsx"), [1]);
  assert.deepStrictEqual(linesFor("animate-layout", 'const style = { transition: "height .2s ease" };\n', "a.tsx"), [1]);
  assert.deepStrictEqual(linesFor("animate-layout", "@keyframes grow {\n  from { width: 0 }\n  to { width: 100% }\n}\n", "a.css"), [1]);
  assert.deepStrictEqual(linesFor("animate-layout", ".a { transition: opacity .2s, transform .2s; }\n", "a.css"), []);
  assert.deepStrictEqual(linesFor("animate-layout", ".a { transition: max-height .3s, line-height .2s; }\n", "a.css"), []);
  assert.deepStrictEqual(linesFor("animate-layout", 'const style = { transition: "opacity .2s", width: 100 };\n', "a.tsx"), []);
  assert.deepStrictEqual(linesFor("animate-layout", "@keyframes loading-bar { to { width: 100% } }\n@keyframes rise { to { transform: none } }\n", "a.css"), []);
});

test("rtl-physical flags left and right sides on a right-to-left screen", () => {
  assert.deepStrictEqual(linesFor("rtl-physical", '<html dir="rtl">\n<div class="ml-4 p-2">x</div>\n', "a.html"), [2]);
  assert.deepStrictEqual(linesFor("rtl-physical", '<p className="text-left">مرحبا بكم</p>\n', "a.tsx"), [1]);
  // The physical offsets are the same tell (issue reported from 3.5.0).
  assert.deepStrictEqual(linesFor("rtl-physical", '<html dir="rtl">\n<div class="left-0 right-0">x</div>\n', "a.html"), [2]);
  assert.deepStrictEqual(linesFor("rtl-physical", '<html dir="rtl">\n<div class="inset-0">x</div>\n', "a.html"), []);
  assert.deepStrictEqual(linesFor("rtl-physical", '<html dir="rtl">\n<div class="-left-0">x</div>\n', "a.html"), [2]);
  assert.deepStrictEqual(linesFor("rtl-physical", '<html dir="rtl"><style>\n.card { margin-left: 8px }\n</style>\n', "a.html"), [2]);
  assert.deepStrictEqual(linesFor("rtl-physical", "<style>\n.t { letter-spacing: .1em }\n</style>\n<p class=\"t\">مرحبا</p>\n", "a.html"), [2]);
  assert.deepStrictEqual(linesFor("rtl-physical", '<html dir="rtl">\n<div class="ml-4 rtl:mr-4 rtl:ml-0">x</div>\n', "a.html"), []);
  assert.deepStrictEqual(linesFor("rtl-physical", '<html dir="ltr">\n<div class="ml-4">x</div>\n', "a.html"), []);
  assert.deepStrictEqual(linesFor("rtl-physical", '<html dir="rtl">\n<div class="ms-4 pe-2 text-start">x</div>\n', "a.html"), []);

  // A physical class behind a variant is as wrong on right-to-left as a plain
  // one; the logical forms stay quiet, and rtl:/ltr: files bail out (#1034).
  assert.deepStrictEqual(linesFor("rtl-physical", '<html dir="rtl">\n<div class="md:ml-4">x</div>\n', "a.html"), [2]);
  assert.deepStrictEqual(linesFor("rtl-physical", '<html dir="rtl">\n<div class="flex gap-2 lg:pl-6">x</div>\n', "a.html"), [2]);
  assert.deepStrictEqual(linesFor("rtl-physical", '<html dir="rtl">\n<p class="sm:text-left">x</p>\n', "a.html"), [2]);
  assert.deepStrictEqual(linesFor("rtl-physical", '<html dir="rtl">\n<div class="hover:border-l-4">x</div>\n', "a.html"), [2]);
  assert.deepStrictEqual(linesFor("rtl-physical", '<html dir="rtl">\n<div class="md:hover:-mr-2">x</div>\n', "a.html"), [2]);
  assert.deepStrictEqual(linesFor("rtl-physical", '<html dir="rtl">\n<div class="md:left-0">x</div>\n', "a.html"), [2]);
  assert.deepStrictEqual(linesFor("rtl-physical", '<html dir="rtl">\n<div class="md:ms-4">x</div>\n', "a.html"), []);
  assert.deepStrictEqual(linesFor("rtl-physical", '<html dir="rtl">\n<div class="lg:ps-6">x</div>\n', "a.html"), []);
  assert.deepStrictEqual(linesFor("rtl-physical", '<html dir="rtl">\n<p class="sm:text-start">x</p>\n', "a.html"), []);
  assert.deepStrictEqual(linesFor("rtl-physical", '<html dir="rtl">\n<div class="rtl:text-start">x</div>\n', "a.html"), []);
});
