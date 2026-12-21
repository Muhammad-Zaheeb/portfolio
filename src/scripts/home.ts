import { startSky } from './sky';

const find = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const findAll = <T extends HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)];
const root = document.documentElement;

/* ---- header: a dark ground once the page moves, and the small name once the big one has gone ---- */

const onScroll = () => {
  root.classList.toggle('moved', scrollY > 30);
  root.classList.toggle('past', scrollY > innerHeight * 0.7);
  if (scrollY > 60) root.classList.add('done');
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ---- text editor: one node per letter, reusing the nodes that are already there ---- */

const line = find<HTMLInputElement>('#line');
const nodes = find<HTMLOListElement>('#nodes');
const link = () => {
  const letters = [...line.value];
  while (nodes.children.length > letters.length) nodes.lastChild!.remove();
  letters.forEach((letter, i) => {
    let node = nodes.children[i];
    if (!node) {
      node = document.createElement('li');
      node.append(document.createElement('span'));
      nodes.append(node);
    }
    node.firstElementChild!.textContent = letter === ' ' ? '\u00a0' : letter;
  });
};
line.addEventListener('input', link);
link();

/* ---- prices: the chosen package starts the message and the enquiry form ---- */

const draft = find('#draft');
const whatsapp = find<HTMLAnchorElement>('#wa');
const need = find<HTMLSelectElement>('#f-package');
const choose = () => {
  const tier = document.querySelector<HTMLInputElement>('[name=tier]:checked');
  if (!tier) return;
  draft.querySelector('em')!.textContent = tier.value.toLowerCase();
  const url = new URL(whatsapp.href);
  url.searchParams.set('text', draft.textContent!.trim());
  // WhatsApp shows a plus sign literally, so spaces are sent as %20.
  whatsapp.href = url.href.replace(/\+/g, '%20');
  need.value = tier.value;
};
findAll('[name=tier]').forEach((tier) => tier.addEventListener('change', choose));
choose();

/* ---- the sky, and the survey answers that light its points ---- */

const sky = startSky(find<HTMLCanvasElement>('#sky'));
if (!sky) root.classList.remove('gl');

const answers = findAll<HTMLButtonElement>('.picks button');
const light = (chosen: HTMLButtonElement) => {
  answers.forEach((a) => a.setAttribute('aria-pressed', String(a === chosen)));
  sky?.light(Number(chosen.dataset.count));
};
answers.forEach((a) => a.addEventListener('click', () => light(a)));
light(answers.find((a) => a.getAttribute('aria-pressed') === 'true') ?? answers[0]);
