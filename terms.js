// Runs on both kinds of page. terms/list.txt names every term, newest first.
// index.html: makes the list from the terms' own pages.
// terms/<name>.html: adds the list at the side, the previous and next links, and the replay buttons.
const home = new URL("./", import.meta.url);
const pageOf = (slug) => new URL(`terms/${slug}.html`, home);

async function read(url) {
  const reply = await fetch(url, { cache: "no-cache" });
  if (!reply.ok) throw new Error(`${url} did not load (${reply.status})`);
  return reply.text();
}

// The words come from the term's own page, so they are written only once.
async function readTerm(slug) {
  const url = pageOf(slug);
  try {
    const page = new DOMParser().parseFromString(await read(url), "text/html");
    const words = (selector) => page.querySelector(selector)?.textContent ?? "";
    return { url, name: words("h1") || slug, meaning: words(".meaning"), date: words("time"), picture: page.querySelector("figure svg") };
  } catch (error) {
    console.error(error);
    return { url, name: slug, meaning: "This term did not load.", date: "" };
  }
}

function make(tag, text = "", details = {}) {
  const element = Object.assign(document.createElement(tag), details);
  element.textContent = text;
  return element;
}

function makeCard({ url, name, meaning, date, picture }) {
  const link = make("a", "", { href: url });
  if (picture) {
    picture = document.importNode(picture, true);
    // The name and meaning are right beside it, so a screen reader skips this copy.
    picture.removeAttribute("role");
    picture.removeAttribute("aria-label");
    picture.setAttribute("aria-hidden", "true");
    for (const image of picture.querySelectorAll("image")) {
      image.setAttribute("href", new URL(image.getAttribute("href"), url));
    }
    link.append(picture);
  }
  const words = make("div", "", { className: "words" });
  words.append(make("h2", name), make("time", date), make("p", meaning));
  link.append(words);
  const item = make("li");
  item.append(link);
  return item;
}

async function showList(list, slugs) {
  // An old link such as #safe-area goes to that term's page.
  const followOldLink = () => {
    const slug = location.hash.slice(1);
    if (!slugs.includes(slug)) return false;
    location.replace(pageOf(slug));
    return true;
  };
  if (followOldLink()) return;
  addEventListener("hashchange", followOldLink);

  // The list arrives after the page, so put the reader back where they were ourselves.
  const returning = performance.getEntriesByType("navigation")[0]?.type !== "navigate";
  history.scrollRestoration = "manual";
  addEventListener("pagehide", () => sessionStorage.setItem("listTop", scrollY));

  list.append(...(await Promise.all(slugs.map(readTerm))).map(makeCard));
  if (returning) scrollTo(0, Number(sessionStorage.getItem("listTop")));
}

async function showNeighbours(side, slugs) {
  const here = slugs.findIndex((slug) => pageOf(slug).pathname === location.pathname);
  const terms = await Promise.all(slugs.map(readTerm));

  const list = make("ul");
  terms.forEach(({ url, name }, index) => {
    const link = make("a", name, { href: url });
    if (index === here) link.ariaCurrent = "page";
    const item = make("li");
    item.append(link);
    list.append(item);
  });
  side.append(list);
  const current = list.querySelector("[aria-current]");
  if (current) side.scrollTop = current.offsetTop - side.clientHeight / 2;

  if (here < 0) return;
  const near = make("nav", "", { className: "near", ariaLabel: "Previous and next" });
  for (const [label, term] of [["Previous", terms[here - 1]], ["Next", terms[here + 1]]]) {
    if (!term) continue;
    const link = make("a", "", { href: term.url, className: label.toLowerCase() });
    link.append(make("small", label), term.name);
    near.append(link);
  }
  if (near.children.length) document.querySelector("#term").append(near);
}

// A "Replay" button shows its picture as it was before, waits, then lets it change.
const timers = new WeakMap();
addEventListener("click", (event) => {
  const figure = event.target.closest("[data-replay]")?.closest("figure");
  if (!figure) return;
  clearTimeout(timers.get(figure));
  figure.classList.add("before");
  timers.set(figure, setTimeout(() => figure.classList.remove("before"), 1000));
});

const list = document.querySelector("#list");
try {
  const slugs = (await read(new URL("terms/list.txt", home))).split(/\s+/).filter(Boolean);
  if (list) await showList(list, slugs);
  else await showNeighbours(document.querySelector(".side"), slugs);
} catch (error) {
  console.error(error);
  if (list) list.textContent = "The terms did not load. Try reloading the page.";
}
