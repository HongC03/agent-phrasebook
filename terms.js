// Loads every term named in terms/list.txt, in that order.
const page = document.querySelector("#terms");

async function read(path) {
  const reply = await fetch(path, { cache: "no-cache" });
  if (!reply.ok) throw new Error(`${path} did not load (${reply.status})`);
  return reply.text();
}

async function loadTerm(slug) {
  const article = document.createElement("article");
  article.id = slug;
  try {
    article.innerHTML = await read(`terms/${slug}.html`);
    const heading = article.querySelector("h2");
    heading.innerHTML = `<a href="#${slug}">${heading.innerHTML}</a>`;
  } catch (error) {
    console.error(error);
    article.textContent = `The term "${slug}" did not load.`;
  }
  return article;
}

// A "Replay" button shows its scene as it was before, waits, then lets it change.
const timers = new WeakMap();
page.addEventListener("click", (event) => {
  const scene = event.target.closest("[data-replay]")?.closest(".scene");
  if (!scene) return;
  clearTimeout(timers.get(scene));
  scene.classList.add("before");
  timers.set(scene, setTimeout(() => scene.classList.remove("before"), 1000));
});

try {
  const slugs = (await read("terms/list.txt")).split(/\s+/).filter(Boolean);
  page.append(...(await Promise.all(slugs.map(loadTerm))));
  // The terms were not there when the browser first looked for the link's target.
  if (location.hash) location.replace(location.hash);
} catch (error) {
  console.error(error);
  page.textContent = "The terms did not load. Try reloading the page.";
}
