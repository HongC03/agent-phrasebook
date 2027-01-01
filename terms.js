// Loads every term named in terms/list.txt, in that order.
// Shows the list, or one term when the address ends in its name, like #safe-area.
const list = document.querySelector("#list");
const termView = document.querySelector("#term");
const siteName = document.title;
const terms = new Map(); // name in the address -> { article, row }

async function read(path) {
  const reply = await fetch(path, { cache: "no-cache" });
  if (!reply.ok) throw new Error(`${path} did not load (${reply.status})`);
  return reply.text();
}

async function loadTerm(slug) {
  const article = document.createElement("article");
  article.tabIndex = -1;
  article.hidden = true;
  try {
    article.innerHTML = await read(`terms/${slug}.html`);
  } catch (error) {
    console.error(error);
    article.innerHTML = `<h2>${slug}</h2><p class="meaning">This term did not load.</p>`;
  }
  return [slug, { article, row: makeRow(slug, article) }];
}

// The row's words come from the term's own file, so they are written only once.
function makeRow(slug, article) {
  const row = document.createElement("a");
  row.href = `#${slug}`;
  for (const [part, selector] of [["name", "h2"], ["date", "time"], ["about", ".meaning"]]) {
    const span = document.createElement("span");
    span.className = part;
    span.textContent = article.querySelector(selector)?.textContent ?? "";
    row.append(span);
  }
  return row;
}

let open; // the term on screen, or undefined for the list

function show() {
  const last = open;
  open = terms.get(location.hash.slice(1));

  if (last) last.article.hidden = true;
  if (open) open.article.hidden = false;
  list.hidden = Boolean(open);
  termView.hidden = !open;
  document.title = open ? `${open.row.firstChild.textContent} | ${siteName}` : siteName;

  scrollTo(0, open ? 0 : Number(sessionStorage.getItem("listTop")));
  // Keep the keyboard where the reader is: in the term, or on the row they came from.
  (open?.article ?? last?.row)?.focus({ preventScroll: true });
}

// A "Replay" button shows its scene as it was before, waits, then lets it change.
const timers = new WeakMap();
termView.addEventListener("click", (event) => {
  const scene = event.target.closest("[data-replay]")?.closest(".scene");
  if (!scene) return;
  clearTimeout(timers.get(scene));
  scene.classList.add("before");
  timers.set(scene, setTimeout(() => scene.classList.remove("before"), 1000));
});

try {
  const slugs = (await read("terms/list.txt")).split(/\s+/).filter(Boolean);
  for (const [slug, term] of await Promise.all(slugs.map(loadTerm))) {
    terms.set(slug, term);
    termView.append(term.article);
    const item = document.createElement("li");
    item.append(term.row);
    list.append(item);
  }
  history.scrollRestoration = "manual"; // show() puts the list back where it was
  addEventListener("hashchange", () => {
    if (!open) sessionStorage.setItem("listTop", scrollY);
    show();
  });
  if (terms.has(location.hash.slice(1))) show();
} catch (error) {
  console.error(error);
  list.textContent = "The terms did not load. Try reloading the page.";
}
