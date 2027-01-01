// Checks every term against the rules in AGENTS.md. Run it with: node check.mjs
// It only reports what is certainly wrong. Matters of taste are for your eyes, on compare.html.
import { readdirSync, readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const filesIn = (folder) => readdirSync(new URL(folder, import.meta.url));
const tidy = (text) => text.replace(/\s+/g, " ").trim();

const PARTS = ["h1", "p.meaning", "time", "div.scenes", "p.key", "h2 Where I met it", "p", "h2 Say it to an agent", "blockquote", "h2 Source", "p"];
const MODEL = "viewport-clipping";

const problems = new Map();
function report(file, line, message) {
  if (!problems.has(file)) problems.set(file, new Set());
  problems.get(file).add(line ? `line ${line}: ${message}` : message);
}

// --- Reading a page into a tree of { tag, attributes, children, parent, at, inner } ---

const TOKEN = /<!--[\s\S]*?-->|<!doctype[^>]*>|<\/([\w:-]+)\s*>|<([\w:-]+)((?:\s+[\w:-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*(\/?)>|[^<]+|</gi;
const NO_END_TAG = ["meta", "link", "br", "hr", "img", "wbr"];
const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”" };
const decode = (text) => text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (whole, hex, number, name) =>
  hex ? String.fromCodePoint(parseInt(hex, 16)) : number ? String.fromCodePoint(number) : NAMED[name] ?? whole);

function parse(source, say) {
  const root = { tag: "", attributes: {}, children: [], at: 0 };
  let open = root;
  for (const { 0: whole, 1: closes, 2: tag, 3: attributes, 4: slash, index } of source.matchAll(TOKEN)) {
    if (closes) {
      if (closes !== open.tag) {
        say({ at: index }, `</${closes}> is here, but ${open.tag ? `<${open.tag}> is still open` : "nothing is open"}. Close each tag in order.`);
        return null;
      }
      open.inner = source.slice(open.from, index);
      open = open.parent;
    } else if (tag) {
      const node = { tag, attributes: {}, children: [], parent: open, at: index, from: index + whole.length, inner: "" };
      for (const [, name, value = ""] of attributes.matchAll(/([\w:-]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'>]+))?/g)) {
        node.attributes[name] = decode(value.replace(/^(["'])(.*)\1$/s, "$2"));
      }
      open.children.push(node);
      const drawn = tag === "svg" || within(node, ["svg"]);
      if (!NO_END_TAG.includes(tag) && !(slash && drawn)) open = node;
    } else if (!whole.startsWith("<!")) {
      open.children.push({ text: decode(whole), children: [], parent: open, at: index });
    }
  }
  if (open !== root) {
    say(open, `<${open.tag}> is never closed. Add </${open.tag}>.`);
    return null;
  }
  return root;
}

const parents = (node) => node.parent ? [node.parent, ...parents(node.parent)] : [];
const within = (node, tags) => parents(node).some(({ tag }) => tags.includes(tag));
const all = (node) => node.children.flatMap((child) => [child, ...all(child)]);
const find = (node, tag) => all(node).filter((child) => child.tag === tag);
const words = (node) => tidy([node, ...all(node)].map(({ text }) => text ?? "").join(""));
const classes = (node) => (node.attributes?.class ?? "").split(/\s+/).filter(Boolean);
const parts = (node) => node.children.filter(({ tag, text }) => tag || text.trim());
const nameOf = (node) => node.text ? `the loose words “${tidy(node.text)}”` : [node.tag, ...classes(node)].join(".") + (node.tag === "h2" ? ` ${words(node)}` : "");

// --- What style.css offers ---

const siteClasses = new Set();
const pictureClasses = new Set(["moves", "appears"]);
const sets = { fill: new Set(), stroke: new Set() };
for (const [, selectors, body] of read("style.css").replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  for (const selector of selectors.split(",").map(tidy)) {
    for (const [, name] of selector.matchAll(/\.([a-z][\w-]*)/g)) {
      siteClasses.add(name);
      if (selector.startsWith("svg ")) pictureClasses.add(name);
    }
    const alone = selector.match(/^svg \.([\w-]+)$/)?.[1];
    for (const paint of ["fill", "stroke"]) {
      if (alone && new RegExp(`(^|[;\\s])${paint}\\s*:`).test(body)) sets[paint].add(alone);
    }
  }
}

// --- The rules ---

// True only when a new sentence surely starts inside the text. "e.g. Safari" and "vs. Chrome" are fine.
const hasSecondSentence = (text) => /(?<!\b(?:[A-Za-z]|vs|etc))[.?!][”’)]*\s+[“‘(]?\p{Lu}/u.test(text);
const isOneSentence = (text) => /[.?!][”’)]*$/.test(text) && !hasSecondSentence(text);

function checkWords(page, say) {
  const look = (node, text, inPicture) => {
    const near = (match) => `“${tidy(text.slice(Math.max(0, match.index - 20), match.index + 20))}”`;
    const dash = text.match(/—/);
    if (dash) say(node, `There is an em dash in ${near(dash)}. Use a full stop or a comma.`);
    const emoji = text.match(/\p{Emoji_Presentation}|\uFE0F/u);
    if (emoji) say(node, `There is an emoji in ${near(emoji)}. Take it out.`);
    // A picture of a screen may show code, which keeps its straight quotes.
    const quote = text.match(inPicture ? /(?<=\p{L})'(?=\p{L})/u : /["']/);
    if (quote) say(node, `There is a straight quote in ${near(quote)}. Use curly quotes: “ ” ‘ ’.`);
  };
  for (const node of all(page)) {
    if (node.text && !within(node, ["code", "script", "style"])) look(node, node.text, within(node, ["svg"]));
    for (const name of ["aria-label", "title", "alt"]) {
      if (node.attributes?.[name]) look(node, node.attributes[name], false);
    }
  }
}

function checkPrivate(source, say) {
  const look = (text, pattern, message) => {
    for (const { 0: found, index } of text.matchAll(pattern)) say({ at: index }, message(tidy(found)));
  };
  look(source, /[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/gi, (found) => `“${found}” is an email address. This repo is public, so take it out.`);
  look(source, /(claude\.ai\/(chat|share)|chatgpt\.com\/(c|share)|gemini\.google\.com\/(app|share))\/[^\s"<]*/gi, (found) => `“${found}” is a chat link. This repo is public, so take it out.`);
  const noLinks = source.replace(/https?:\/\/[^\s"'<>]+/g, (link) => " ".repeat(link.length));
  look(noLinks, /\b[a-z]:[\\/](?!\/)[^\s"<]*|\bfile:\/[^\s"<]*|(?<![\w.])(\/Users|\/home|~)\/[^\s"<]*/gi, (found) => `“${found}” is a path on someone’s computer. This repo is public, so take it out.`);
}

function checkLooks(main, say) {
  for (const node of all(main).filter(({ tag }) => tag)) {
    const inPicture = within(node, ["svg"]);
    if (["style", "script"].includes(node.tag)) say(node, `Take out this <${node.tag}>. The look comes from style.css and the behaviour from terms.js.`);

    for (const name of classes(node)) {
      if (!(inPicture ? pictureClasses : siteClasses).has(name)) say(node, `The class “${name}” is not one of the ${inPicture ? "picture " : ""}classes in style.css. Use one that is.`);
    }

    const styles = (node.attributes.style ?? "").split(";").map((style) => style.split(/:(.*)/s).map(tidy)).filter(([name]) => name);
    const hidden = styles.filter(([name, value = ""]) => /^--(?!from$)/.test(name) || /#[\da-f]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\(/i.test(value.replace(/url\([^)]*\)/g, "")));
    for (const style of [...Object.entries(node.attributes), ...styles]) {
      const [name, value = ""] = style;
      const isColour = /^(fill|stroke|color|(stop|flood|lighting|background)-color|background)$/.test(name) && !/^(none|inherit|freeze|remove|url\(.*)$/.test(value);
      if (isColour || hidden.includes(style)) say(node, `The colour “${name}: ${value}” is written in. Take it out and use a shape class from style.css, so it also works in dark.`);
      if (/^font(-size)?$/.test(name)) say(node, `The text size “${name}: ${value}” is written in. Take it out. Text is 12, or 11 with the class “small”.`);
    }

    if (node.tag === "a" && !/^(https?:|#)/.test(node.attributes.href ?? "")) checkFile(node, "link", say);
  }
}

// Looks the name up in its folder, because the live site cares about big and small letters and Windows does not.
function checkFile(node, kind, say, folder = "") {
  const href = (node.attributes.href ?? "").replace(/[?#].*/, "");
  const [, path, name] = href.match(/^(.*\/)?([^/]*)$/);
  let found = false;
  try {
    found = href.startsWith(folder) && !/^\/|:/.test(href) && filesIn(`terms/${path ?? ""}`).includes(name);
  } catch { /* There is no such folder. */ }
  if (!found) say(node, `The ${kind} “${href}” leads to no file${folder ? " in pictures/" : ""}. Check its href.`);
}

const SHAPES = ["rect", "circle", "ellipse", "path", "polygon", "polyline", "line"];

function checkPicture(figure, say) {
  const [svg, caption, button, ...rest] = parts(figure);
  if (svg?.tag !== "svg" || caption?.tag !== "figcaption" || (button && button.tag !== "button") || rest.length) {
    say(figure, "A figure holds an <svg>, then a <figcaption>, then a replay <button> if the picture moves, and nothing else.");
    return;
  }

  if (svg.attributes.viewBox !== "0 0 360 270") say(svg, 'The picture is not 360 by 270. Use viewBox="0 0 360 270" and draw to fit it.');
  if (svg.attributes.role !== "img") say(svg, 'Add role="img" to the picture’s <svg>.');
  if (!svg.attributes["aria-label"]?.trim()) say(svg, "The picture has no aria-label. Say in it what the picture shows.");

  const [label, ...after] = parts(caption);
  const sentence = tidy(after.map(words).join(" "));
  if (label?.tag !== "b" || !/[^.]\.$/.test(words(label)) || find(caption, "b").length !== 1 || !isOneSentence(sentence)) {
    say(caption, "The caption should be a short bold label, then one sentence, both with a full stop: <b>On a phone.</b> The safe area stays clear of the notch.");
  }

  for (const node of all(svg).filter(({ tag }) => tag)) {
    const around = [node, ...parents(node).slice(0, parents(node).indexOf(svg))];
    if (node.tag === "image") checkFile(node, "image", say, "../pictures/");
    if (SHAPES.includes(node.tag) && !within(node, ["defs", "symbol", "clipPath", "mask", "pattern"])) {
      const paint = node.tag === "line" ? "stroke" : "fill";
      if (!around.some((one) => one.attributes[paint] || one.attributes.style?.includes(paint) || classes(one).some((name) => sets[paint].has(name)))) {
        say(node, `This <${node.tag}> has no class that sets its ${paint}, so it is ${paint === "fill" ? "black" : "invisible"}. Give it a shape class from style.css.`);
      }
    }
    if (node.tag === "foreignObject") say(node, "Use <text> for words in a picture, not <foreignObject>, so they get the right size.");
    if (node.tag === "text") {
      const scaled = around.some(({ tag, attributes: { transform = "", style = "", viewBox, width, height } }) =>
        /scale\(/.test(transform + style) || (tag === "svg" && viewBox && !tidy(viewBox).endsWith(` ${width} ${height}`)));
      if (scaled) say(node, `“${words(node)}” is inside something that is scaled, so it is not 11 or 12. Draw it at full size.`);
    }
    if (classes(node).includes("moves") && !/--from:\s*-?[\d.]+px/.test(node.attributes.style ?? "")) {
      say(node, 'This part has the class “moves” but no start. Add one in pixels, such as style="--from: -88px".');
    }
  }

  const moves = all(svg).some((node) => classes(node).some((name) => name === "moves" || name === "appears"));
  const replays = button && "data-replay" in button.attributes && words(button);
  if (moves && !replays) say(figure, "This picture moves, so it needs a button under the caption: <button type=\"button\" data-replay>Replay the jump</button>.");
  if (button && !moves) say(button, "Nothing in this picture moves, so take out the button. Moving parts have the class “moves” or “appears”.");
}

function checkKey(key, figures, say) {
  const used = figures.flatMap((figure) => all(figure)).flatMap(classes);
  const blue = used.some((name) => name.startsWith("look"));
  const red = used.some((name) => name.startsWith("wrong"));
  if (!blue && !red) {
    say(key, "The pictures have no blue and no red. Use blue for what you want to look at.");
    return;
  }
  const colours = [
    blue && '<b class="look-word">blue</b> is what you want to look at',
    red && '<b class="wrong-word">red</b> is what goes wrong',
  ].filter(Boolean).join(" and ");
  const good = [`In the pictures, ${colours}.`];
  if (figures.length === 1) good.push(`In the picture, ${colours}.`);
  if (!good.includes(tidy(key.inner))) say(key, `The colour key should name only the colours you drew. Here that is: ${good.at(-1)}`);
}

function checkParts(slug, main, say) {
  const found = parts(main);
  const wrong = [...PARTS, undefined].findIndex((part, index) => part !== (found[index] && nameOf(found[index])));
  if (wrong >= 0) {
    const is = found[wrong] ? `it is ${nameOf(found[wrong])}` : "it is missing";
    const should = PARTS[wrong] ? `Part ${wrong + 1} should be ${PARTS[wrong]}, but ${is}` : `There should be nothing after the source, but there is ${nameOf(found[wrong])}`;
    say(found[wrong] ?? main, `The parts of the page are not the usual ones. ${should}. The order is: ${PARTS.join(", ")}.`);
    return;
  }

  const [name, meaning, time, scenes, key, , where, , quote, , source] = found;
  for (const [part, title] of [[name, "name"], [where, "text under “Where I met it”"]]) {
    if (!words(part)) say(part, `The ${title} is empty. Write it.`);
  }

  // "N+1 query" can be n-1-query or n1-query.
  const spelled = words(name).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f’]/g, "").split(/\s+/)
    .map((word) => word.split(/[^a-z\d]+/).filter(Boolean)).filter((word) => word.length);
  if (spelled.length && !new RegExp(`^${spelled.map((word) => word.join("-?")).join("-")}$`).test(slug)) {
    say(name, `The file name does not match the term “${words(name)}”. Name the file ${spelled.map((word) => word.join("-")).join("-")}.html, or correct the <h1>.`);
  }

  if (!isOneSentence(words(meaning))) say(meaning, "The meaning should be one sentence that ends with a full stop.");

  const iso = time.attributes.datetime ?? "";
  const date = new Date(`${iso}T00:00:00Z`);
  if (!/^\d{4}-\d\d-\d\d$/.test(iso) || isNaN(date) || date.toISOString().slice(0, 10) !== iso) {
    say(time, `“${iso}” is not a real date. Write it like this: <time datetime="2027-01-01">1 January 2027</time>.`);
  } else {
    const shown = date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    if (words(time) !== shown) say(time, `The date shows “${words(time)}”, but its datetime says ${shown}. Make them the same.`);
  }

  const figures = parts(scenes);
  if (figures.length < 1 || figures.length > 2 || figures.some(({ tag }) => tag !== "figure")) {
    say(scenes, "There should be one or two pictures here, each in its own <figure>, and nothing else.");
  }
  checkKey(key, figures, say);

  if (!/^“[^]+”$/.test(words(quote))) say(quote, "The sentence for an agent should start with “ and end with ”.");
  const links = find(source, "a");
  if (links.length !== 1 || !/^https?:\/\//.test(links[0].attributes.href ?? "") || !words(links[0])) {
    say(source, "The source should be one link to a web page, with words in it.");
  }
}

// Everything around the term itself is the same on every page, apart from the title.
function checkFrame(source, model, say) {
  const frame = (page) => {
    const [top, rest = ""] = page.replace(/<title>.*<\/title>/, "<title></title>").split(/(?=<h1)/);
    return { top, bottom: rest.slice(rest.lastIndexOf("</main>")) };
  };
  for (const end of ["top", "bottom"]) {
    const [mine, theirs] = [source, model].map((page) => frame(page)[end].split("\n").map(tidy).filter(Boolean));
    const index = [...theirs, undefined].findIndex((line, number) => line !== mine[number]);
    if (index >= 0) {
      say(null, `The ${end} of the page is not the same as in terms/${MODEL}.html. It should have ${theirs[index] ?? "nothing"} where it has ${mine[index] ?? "nothing"}.`);
    }
  }
}

// --- Run them all ---

const listed = read("terms/list.txt").split(/\s+/).filter(Boolean);
const slugs = filesIn("terms/").filter((file) => file.endsWith(".html")).map((file) => file.slice(0, -5));

for (const slug of new Set(listed)) {
  if (!slugs.includes(slug)) report("terms/list.txt", 0, `“${slug}” has no page. Add terms/${slug}.html, or take the line out.`);
  if (listed.indexOf(slug) !== listed.lastIndexOf(slug)) report("terms/list.txt", 0, `“${slug}” is there more than once. Keep one line.`);
}
for (const slug of slugs) {
  if (!listed.includes(slug)) report("terms/list.txt", 0, `terms/${slug}.html is not in the list. Add “${slug}” as the first line.`);
  if (!/^[a-z\d]+(-[a-z\d]+)*$/.test(slug)) report(`terms/${slug}.html`, 0, "The file name should have only small letters and numbers, with hyphens for spaces.");
}

// Oldest first, so words left over from a copied page are reported on the new page.
const age = (slug) => listed.includes(slug) ? listed.indexOf(slug) : -1;
const seen = new Map();
for (const slug of slugs.sort((a, b) => age(b) - age(a))) {
  const file = `terms/${slug}.html`;
  const source = read(file);
  const say = (node, message) => report(file, node && source.slice(0, node.at).split("\n").length, message);

  checkPrivate(source, say);
  if (slugs.includes(MODEL) && slug !== MODEL) checkFrame(source, read(`terms/${MODEL}.html`), say);

  const page = parse(source, say);
  if (!page) continue;
  const [main] = find(page, "main");
  if (!main) {
    say(null, `There is no <main>. Start again from a copy of terms/${MODEL}.html.`);
    continue;
  }
  checkWords(page, say);
  checkLooks(main, say);
  const figures = find(main, "figure");
  for (const figure of figures) checkPicture(figure, say);
  checkParts(slug, main, say);

  const [title] = find(page, "title");
  const [name] = find(main, "h1");
  if (title && name && words(title) !== `${words(name)} | Agent Phrasebook`) {
    say(title, `The title does not match the name. It should be: ${words(name)} | Agent Phrasebook.`);
  }

  // Two terms may share a place or a source, so those are not compared.
  const own = [
    ...find(main, "p").filter((node) => classes(node).includes("meaning")).map((node) => ["meaning", node, words(node)]),
    ...find(main, "blockquote").map((node) => ["sentence for an agent", node, words(node)]),
    ...find(main, "figcaption").map((node) => ["caption", node, words(node)]),
    ...figures.flatMap((figure) => parts(figure).filter(({ tag }) => tag === "svg")).flatMap((node) => [
      ["aria-label", node, node.attributes["aria-label"]],
      ["picture", node, tidy(node.inner)],
    ]),
  ];
  for (const [kind, node, text] of own) {
    if (!text) continue;
    const key = `${kind}: ${text}`;
    if (seen.has(key)) say(node, `This ${kind} is the same as one in ${seen.get(key)}. Make one for this term.`);
    else seen.set(key, file);
  }
}

if (problems.size) {
  for (const [file, messages] of problems) console.log(`${file}\n${[...messages].map((message) => `  ${message}\n`).join("")}`);
  console.log("Fix these, then run the check again.");
  process.exitCode = 1;
} else {
  console.log(`No problems found. Terms checked: ${slugs.length}.`);
}
