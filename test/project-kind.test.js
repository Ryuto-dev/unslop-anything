"use strict";

const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const fs = require("fs");
const os = require("os");
const { scan, main } = require("../skills/unslop-anything/scripts/detect.js");

function withTree(files, fn) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "unslop-int-"));
  try {
    for (const [name, content] of Object.entries(files)) {
      const full = path.join(root, name);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, content);
    }
    return fn(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

const hoverCount = (dir) => scan([dir]).findings.filter((f) => f.rule === "hover-only").length;

test("a Remix project is recognised as web", () => {
  withTree({ "a.css": ".btn:hover { color: red; }\n", "package.json": '{"dependencies":{"@remix-run/react":"2"}}' }, (root) => {
    assert.strictEqual(hoverCount(root), 0);
  });
});

test("a website with exponential-backoff or export-to-csv is recognised as web (issue #565)", () => {
  for (const dep of ["exponential-backoff", "export-to-csv", "expose-loader"]) {
    withTree({ "a.css": ".btn:hover { color: red; }\n", "package.json": `{"dependencies":{"next":"15.0.0","${dep}":"1.0.0"}}` }, (root) => {
      assert.strictEqual(hoverCount(root), 0, dep);
    });
  }
});


test("native files in a web repo are not read as web (issue #1039)", () => {
  const swift = 'import SwiftUI\n\nstruct HomeView: View {\n    var body: some View {\n        NavigationStack {\n            Text("Home").toolbar { Button { open() } label: { Image(systemName: "line.3.horizontal") } }\n        }\n    }\n}\n';
  const kotlin = "package com.example\n\n@Composable\nfun HomeScreen() {\n    ModalNavigationDrawer(drawerContent = { Menu() }) {\n        Content()\n    }\n}\n";
  const dart = "Widget build(BuildContext context) {\n  return Scaffold(drawer: const AppDrawer(), body: const Home());\n}\n";
  const tsx = 'export default function Nav() {\n  return <div className="drawer"><nav /></div>;\n}\n';
  withTree({
    "package.json": '{"dependencies":{"next":"15.0.0","react":"19.0.0","react-dom":"19.0.0"}}',
    "ios/App/HomeView.swift": swift,
    "android/app/src/main/java/com/example/HomeScreen.kt": kotlin,
    "flutter_app/lib/home.dart": dart,
    "src/nav.tsx": tsx,
  }, (root) => {
    // The phone-only rule fires on the native files even though the root
    // package.json describes a website ...
    const drawer = (dir) => scan([dir]).findings.filter((f) => f.rule === "drawer-nav").map((f) => f.file.split("/").pop());
    assert.deepStrictEqual(drawer(path.join(root, "ios")).sort(), ["HomeView.swift"]);
    assert.deepStrictEqual(drawer(path.join(root, "android")).sort(), ["HomeScreen.kt"]);
    assert.deepStrictEqual(drawer(path.join(root, "flutter_app")).sort(), ["home.dart"]);
    // ... and the web file of the same repo keeps its web kind, so the
    // mobile-only rule still skips it.
    assert.deepStrictEqual(drawer(path.join(root, "src")), []);
    // The explicit platform flag behaves the same as before: the three
    // native files report, and the web file still does not.
    const all = scan([root], { platform: "mobile" }).findings.filter((f) => f.rule === "drawer-nav").map((f) => f.file.split("/").pop()).sort();
    assert.deepStrictEqual(all, ["HomeScreen.kt", "HomeView.swift", "home.dart"]);
  });
});

test("a scoped web framework other than Remix is still not mistaken for web", () => {
  withTree({ "a.css": ".btn:hover { color: red; }\n", "package.json": '{"dependencies":{"@remix-runner/x":"2"}}' }, (root) => {
    assert.strictEqual(hoverCount(root), 1);
  });
});

test("a scan target that does not exist is named in the error", () => {
  withTree({}, (root) => {
    const missing = path.join(root, "nope");
    assert.throws(() => scan([missing]), (error) => error.message === `Cannot read ${missing}`);
  });
});
