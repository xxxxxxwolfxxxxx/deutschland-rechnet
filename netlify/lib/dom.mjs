// linkedom um das ergänzen, was die Rechnerseiten benutzen.
import { parseHTML } from 'linkedom';

const prototypVon = (tag) => Object.getPrototypeOf(parseHTML(`<${tag}></${tag}>`).document.querySelector(tag));
const optionsWert = (option) => option.getAttribute('value') ?? option.textContent.trim();

Object.defineProperty(prototypVon('select'), 'value', {
  configurable: true,
  get() {
    const optionen = [...this.querySelectorAll('option')];
    const gewaehlt = optionen.find((o) => o.hasAttribute('selected')) ?? optionen[0];
    return gewaehlt ? optionsWert(gewaehlt) : '';
  },
  set(wert) {
    this.querySelectorAll('option').forEach((o) => o.toggleAttribute('selected', optionsWert(o) === String(wert)));
  },
});

const eingabe = prototypVon('input');
Object.defineProperty(eingabe, 'checked', {
  configurable: true,
  get() { return this.hasAttribute('checked'); },
  set(wert) { this.toggleAttribute('checked', Boolean(wert)); },
});
Object.defineProperty(eingabe, 'valueAsDate', {
  configurable: true,
  get() { return this.value ? new Date(this.value) : null; },
  set(datum) { this.value = datum ? datum.toISOString().slice(0, 10) : ''; },
});

// Ohne Bildschirm gibt es nichts zu scrollen und keine gemessene Breite. Die
// Diagramme bekommen ihre Höchstbreite; im Browser zeichnen sie sich neu.
const DIAGRAMMBREITE = 640;
const element = parseHTML('<p></p>').HTMLElement.prototype;
element.scrollIntoView = () => {};
Object.defineProperty(element, 'clientWidth', { configurable: true, get: () => DIAGRAMMBREITE });

export { parseHTML };
