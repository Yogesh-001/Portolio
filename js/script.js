import {drawCard, drawWeb} from "./art.js";
import {categories, projects} from "./projects.js";

const root = document.documentElement;
const motionControl = document.querySelector(".motion-control");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function syncMotion(active, pause = false) {
  root.classList.toggle("motion-on", active);
  root.classList.toggle("motion-paused", pause);
  const stopped = !active || pause;
  motionControl.setAttribute("aria-pressed", String(stopped));
  motionControl.querySelector(".motion-label").textContent = stopped ? "Resume motion" : "Pause motion";
}

drawWeb(document.querySelector("#hero-web"));
drawWeb(document.querySelector("#ambient-web"), true);
syncMotion(!prefersReducedMotion.matches);
prefersReducedMotion.addEventListener("change", (event) => syncMotion(!event.matches));
motionControl.addEventListener("click", () => {
  const stopped = motionControl.getAttribute("aria-pressed") === "true";
  syncMotion(true, !stopped);
});

const nav = document.querySelector("#site-nav");
const navLinks = [...nav.querySelectorAll("a")];
const menuToggle = document.querySelector(".menu-toggle");
const header = document.querySelector(".site-header");
const sections = navLinks.map((link) => document.querySelector(link.hash));

function closeMenu(returnFocus = false) {
  if (menuToggle.getAttribute("aria-expanded") !== "true") return;
  menuToggle.setAttribute("aria-expanded", "false");
  if (returnFocus) menuToggle.focus();
}

menuToggle.addEventListener("click", () => {
  const open = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!open));
});
nav.addEventListener("click", (event) => {
  if (event.target.closest("a")) closeMenu();
});
document.addEventListener("click", (event) => {
  if (!header.contains(event.target)) closeMenu();
});
header.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMenu(true);
});
window.matchMedia("(max-width: 640px)").addEventListener("change", () => closeMenu());

function updateCurrentSection() {
  const threshold = header.offsetHeight + Math.min(window.innerHeight * .22, 190);
  let index = sections.findLastIndex((section) => section.getBoundingClientRect().top <= threshold);
  const pageBottom = window.scrollY + window.innerHeight >= root.scrollHeight - 4;
  if (pageBottom && window.scrollY > 0) index = sections.length - 1;
  navLinks.forEach((link, linkIndex) => {
    if (linkIndex === Math.max(0, index)) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

let scrollFrame = 0;
function scheduleNavUpdate() {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0;
    updateCurrentSection();
  });
}
window.addEventListener("scroll", scheduleNavUpdate, {passive: true});
window.addEventListener("resize", scheduleNavUpdate);

const projectById = new Map(projects.map((project) => [project.id, project]));
const grid = document.querySelector("#project-grid");
const filterButtons = [...document.querySelectorAll("[data-filter]")];
const count = document.querySelector("#project-count");
const dialog = document.querySelector("#case-dialog");
const dialogTitle = document.querySelector("#case-title");
const dialogLead = document.querySelector("#case-lead");
const dialogMeta = document.querySelector("#case-meta");
const overview = document.querySelector("#overview-panel");
const build = document.querySelector("#build-panel");
const stack = document.querySelector("#case-stack");
const actions = document.querySelector("#case-actions");
const tabs = [...dialog.querySelectorAll('[role="tab"]')];
const workSection = document.querySelector("#work");
let openProjectId = null;
let caseOpener = null;

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function makeCard(project) {
  const card = makeElement("article", "project-card");
  card.dataset.category = project.categories[0];

  const art = makeElement("div", "card-art");
  art.setAttribute("aria-hidden", "true");
  const canvas = makeElement("canvas");
  canvas.width = 680;
  canvas.height = 248;
  art.append(canvas);

  const copy = makeElement("div", "card-content");
  const meta = makeElement("p", "card-meta", [project.team, categories[project.categories[0]]].join(" / "));
  const title = makeElement("h3", null, project.title);
  const summary = makeElement("p", "card-summary", project.summary);
  const link = makeElement("a", "card-link", "View case study");
  link.href = "#work/" + project.id;
  link.dataset.project = project.id;
  link.setAttribute("aria-label", "View case study for " + project.title);
  const plus = makeElement("span", null, "+");
  plus.setAttribute("aria-hidden", "true");
  link.append(plus);
  copy.append(meta, title, summary, link);
  card.append(art, copy);
  return {card, canvas, project};
}

function updateFilter(filter) {
  const visible = filter === "all" ? projects : projects.filter((project) => project.categories.includes(filter));
  const cards = visible.map(makeCard);
  grid.replaceChildren(...cards.map(({card}) => card));
  for (const {card, canvas, project} of cards) {
    const color = getComputedStyle(card).getPropertyValue("--project-accent").trim();
    drawCard(canvas, project.art, color);
  }
  filterButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.filter === filter)));
  count.textContent = visible.length + (visible.length === 1 ? " project" : " projects");
}

function selectTab(activeTab, focus = false) {
  for (const tab of tabs) {
    const selected = tab === activeTab;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !selected;
  }
  if (focus) activeTab.focus();
}
for (const tab of tabs) tab.addEventListener("click", () => selectTab(tab));
dialog.querySelector(".case-tabs").addEventListener("keydown", (event) => {
  const currentIndex = tabs.indexOf(event.target);
  if (currentIndex < 0) return;
  const indexes = {
    ArrowRight: (currentIndex + 1) % tabs.length,
    ArrowLeft: (currentIndex - 1 + tabs.length) % tabs.length,
    Home: 0,
    End: tabs.length - 1,
  };
  if (!(event.key in indexes)) return;
  event.preventDefault();
  selectTab(tabs[indexes[event.key]], true);
});

function showProject(project) {
  if (openProjectId === project.id && dialog.open) return;
  openProjectId = project.id;
  dialogTitle.textContent = project.title;
  dialogLead.textContent = project.summary;
  dialogMeta.textContent = [project.team, ...project.categories.map((category) => categories[category])].join(" / ");
  overview.replaceChildren(
    makeElement("h3", null, "My contribution"),
    makeElement("p", null, project.role),
    makeElement("h3", null, project.team === "Bosch" ? "Outcome" : "Project notes"),
    makeElement("p", null, project.result),
  );
  const list = makeElement("ol");
  for (const step of project.steps) list.append(makeElement("li", null, step));
  build.replaceChildren(list);
  stack.replaceChildren(...project.stack.map((tool) => makeElement("li", null, tool)));
  actions.replaceChildren();
  if (project.repo) {
    const source = makeElement("a", "button secondary", "View repository on GitHub");
    source.href = "https://github.com/Yogesh-001/" + project.repo;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    actions.append(source);
  }
  selectTab(tabs[0]);
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

function syncUrl() {
  const prefix = "#work/";
  const project = location.hash.startsWith(prefix) ? projectById.get(location.hash.slice(prefix.length)) : null;
  if (project) {
    if (!dialog.open && !caseOpener) workSection.scrollIntoView({behavior: "instant"});
    showProject(project);
  } else if (dialog.open) {
    dialog.close();
    const matchingCard = grid.querySelector('[data-project="' + openProjectId + '"]');
    const returnTarget = caseOpener?.isConnected ? caseOpener : matchingCard;
    openProjectId = null;
    caseOpener = null;
    requestAnimationFrame(() => {
      if (!dialog.open) (returnTarget ?? workSection).focus({preventScroll: true});
    });
  }
  scheduleNavUpdate();
}

function requestDialogClose() {
  if (history.state?.openedCase) {
    history.back();
    return;
  }
  history.replaceState(null, "", "#work");
  syncUrl();
}

filterButtons.forEach((button) => button.addEventListener("click", () => updateFilter(button.dataset.filter)));
grid.addEventListener("click", (event) => {
  const link = event.target.closest("a[data-project]");
  if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  event.preventDefault();
  caseOpener = link;
  history.pushState({openedCase: true}, "", link.hash);
  syncUrl();
});
dialog.querySelector(".dialog-close").addEventListener("click", requestDialogClose);
dialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  requestDialogClose();
});
dialog.addEventListener("click", (event) => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  const inside = event.clientX >= bounds.left && event.clientX <= bounds.right
    && event.clientY >= bounds.top && event.clientY <= bounds.bottom;
  if (!inside) requestDialogClose();
});

window.addEventListener("hashchange", syncUrl);
window.addEventListener("popstate", syncUrl);
updateFilter("all");
syncUrl();
