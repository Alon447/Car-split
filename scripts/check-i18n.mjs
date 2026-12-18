#!/usr/bin/env node
// Checks the translation files: every key exists in both languages, and every
// key is used somewhere in src/. Exit code 1 when something is wrong.
// Usage: npm run check:i18n
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const flat = (obj, prefix = "") =>
  Object.entries(obj).flatMap(([k, v]) => (v && typeof v === "object" ? flat(v, `${prefix}${k}.`) : [`${prefix}${k}`]));

const en = flat(JSON.parse(readFileSync("src/i18n/en.json", "utf8")));
const he = flat(JSON.parse(readFileSync("src/i18n/he.json", "utf8")));
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const source = walk("src")
  .filter((f) => /\.(ts|tsx)$/.test(f))
  .map((f) => readFileSync(f, "utf8"))
  .join("\n");

// Keys built at runtime, e.g. t(`weekday.${d}`) or t(`book.${error}`), are listed here by prefix.
const DYNAMIC = ["weekday.", "take.h", "book.endBeforeStart", "book.inPast", "book.tooLong", "book.pickDays", "book.untilBeforeStart", "book.seriesTooLong"];
// Plural forms (i18next): t("x.items", { count }) reads x.items_one / x.items_other.
const base = (key) => key.replace(/_(zero|one|two|few|many|other)$/, "");
const used = (key) =>
  DYNAMIC.some((p) => key.startsWith(p)) || [key, base(key)].some((k) => source.includes(`"${k}"`) || source.includes(`'${k}'`));

const problems = [
  ...en.filter((k) => !he.includes(k)).map((k) => `missing in he.json: ${k}`),
  ...he.filter((k) => !en.includes(k)).map((k) => `missing in en.json: ${k}`),
  ...en.filter((k) => !used(k)).map((k) => `unused: ${k}`),
];
if (problems.length) {
  console.log(problems.join("\n"));
  process.exit(1);
}
console.log(`i18n ok: ${en.length} keys in both languages, all used`);
