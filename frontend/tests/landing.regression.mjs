import assert from 'node:assert/strict';
import { compileComponent, node, renderer, all, text, find, button, click, times, asModule, vueUrl, fetchCalls } from './helpers/vueRenderer.mjs';
const { nextTick } = await import(vueUrl);
import { readFile } from 'node:fs/promises';
const showcase = await compileComponent('src/components/LandingShowcase.vue');
function featureButton(label) {
  const group = find(showcaseRoot, element => element.props['aria-label'] === 'Isprobaj značajke');
  return find(group, element => element.type === 'button' && text(element).includes(label));
}

const showcaseRoot = node('root');
const showcaseApp = renderer.createApp(showcase.component);
showcaseApp.mount(showcaseRoot);
await click(find(showcaseRoot, element => element.props['aria-label'] === 'Ne sviđa mi se: Otvoreni kod: alati za razvoj weba'));
await click(find(showcaseRoot, element => element.props['aria-label'] === 'Sviđa mi se: Otvoreni kod: alati za razvoj weba'));
assert.ok(text(showcaseRoot).includes('Reakcije: 1'));
assert.ok(!text(showcaseRoot).includes('Reakcije: 2'));
await click(button(showcaseRoot, 'Vrati primjer na početak'));
await click(featureButton('Kronologija'));
const chronological = ['10:42', '10:35', '10:28', '10:16'];
assert.deepEqual(times(showcaseRoot), chronological);
await click(button(showcaseRoot, 'Najstarije'));
assert.deepEqual(times(showcaseRoot), [...chronological].reverse());
await click(featureButton('NewsCombo'));
assert.deepEqual(times(showcaseRoot), chronological);
await click(find(showcaseRoot, element => element.props['aria-label'] === 'Sviđa mi se: Otvoreni kod: alati za razvoj weba'));
assert.notDeepEqual(times(showcaseRoot), chronological);
assert.ok(['10:35', '10:16'].includes(times(showcaseRoot)[0]));
await click(find(showcaseRoot, element => element.props['aria-label'] === 'Spremi članak: Kako gradovi postaju zeleniji'));
await click(find(showcaseRoot, element => element.type === 'button' && text(element).startsWith('Spremljeno')));
assert.deepEqual(times(showcaseRoot), ['10:42']);
await click(find(showcaseRoot, element => element.props['aria-label'] === 'Spremi članak: Kako gradovi postaju zeleniji'));
assert.equal(times(showcaseRoot).length, 0);
assert.ok(button(showcaseRoot, 'Odaberi članak i spremi ga'));
await click(button(showcaseRoot, 'Vrati primjer na početak'));
await click(featureButton('NewsCombo'));
assert.deepEqual(times(showcaseRoot), chronological);
await click(featureButton('AI sažetak'));
await click(button(showcaseRoot, 'Otvoreni kod: alati za razvoj weba ↗'));
assert.equal(find(showcaseRoot, element => element.type === 'dialog').open, true);
await click(button(showcaseRoot, 'Vrati primjer na početak'));
await click(featureButton('Kronologija'));
const dislikeLabel = 'Ne sviđa mi se: Otvoreni kod: alati za razvoj weba';
const likeLabel = 'Sviđa mi se: Otvoreni kod: alati za razvoj weba';
await click(find(showcaseRoot, element => element.props['aria-label'] === dislikeLabel));
assert.equal(featureButton('NewsCombo').props['aria-pressed'], true);
assert.equal(find(showcaseRoot, element => element.props['aria-label'] === dislikeLabel).props['aria-pressed'], true);
assert.equal(find(showcaseRoot, element => element.props['aria-label'] === likeLabel).props['aria-pressed'], false);
assert.ok(times(showcaseRoot).indexOf('10:35') >= 2);
assert.ok(times(showcaseRoot).indexOf('10:16') >= 2);
await click(find(showcaseRoot, element => element.props['aria-label'] === dislikeLabel));
assert.equal(find(showcaseRoot, element => element.props['aria-label'] === dislikeLabel).props['aria-pressed'], false);
await click(find(showcaseRoot, element => element.props['aria-label'] === likeLabel));
assert.equal(find(showcaseRoot, element => element.props['aria-label'] === dislikeLabel).props['aria-pressed'], false);
assert.equal(find(showcaseRoot, element => element.props['aria-label'] === likeLabel).props['aria-pressed'], true);
await click(find(showcaseRoot, element => element.props['aria-label'] === dislikeLabel));
assert.equal(find(showcaseRoot, element => element.props['aria-label'] === dislikeLabel).props['aria-pressed'], true);
assert.equal(find(showcaseRoot, element => element.props['aria-label'] === likeLabel).props['aria-pressed'], false);
await click(find(showcaseRoot, element => element.props['aria-label'] === likeLabel));
assert.equal(find(showcaseRoot, element => element.props['aria-label'] === dislikeLabel).props['aria-pressed'], false);
assert.equal(find(showcaseRoot, element => element.props['aria-label'] === likeLabel).props['aria-pressed'], true);
await click(button(showcaseRoot, 'Vrati primjer na početak'));
assert.deepEqual(times(showcaseRoot), chronological);
assert.equal(find(showcaseRoot, element => element.props['aria-label'] === dislikeLabel).props['aria-pressed'], false);
assert.equal(find(showcaseRoot, element => element.props['aria-label'] === likeLabel).props['aria-pressed'], false);
await click(featureButton('Kronologija'));
await click(find(showcaseRoot, element => element.props['aria-label'] === likeLabel));
assert.equal(featureButton('NewsCombo').props['aria-pressed'], true);
assert.ok(times(showcaseRoot).indexOf('10:35') < 2);
assert.equal(fetchCalls, 0);
console.log('PASS: dislike spušta slične članke, poništavanje reakcije, međusobno isključivanje, reset i automatski NewsCombo prikaz.');
showcaseApp.unmount();
console.log('PASS: kronologija, rangiranje reakcijom, spremanje, prazna zbirka, reset, AI poveznica, bez API poziva.');

const backdrop = await compileComponent('src/components/LandingBackdrop.vue');
const art = await compileComponent('src/components/LandingArt.vue');
const algorithm = await compileComponent('src/components/LandingAlgorithm.vue');
const themeSource = await readFile(new URL('../src/stores/theme.js', import.meta.url), 'utf8');
const themeArray = themeSource.split('const availableThemes = [')[1].split(']')[0];
const themeNames = [...themeArray.matchAll(/'([^']+)'/g)].map(match => match[1]);

const calls = [];
let rejectLogin;
globalThis.__landingAuth = {
  login(...args) { calls.push({ type: 'login', args }); return new Promise((_resolve, reject) => { rejectLogin = reject; }); },
  async register(...args) { calls.push({ type: 'register', args }); }
};
globalThis.__landingRouter = { async push(path) { calls.push({ type: 'route', path }); } };
const landing = await compileComponent('src/views/LandingView.vue', {
  'vue-router': asModule('export function useRouter() { return globalThis.__landingRouter; }'),
  '../stores/authStore': asModule('export function useAuthStore() { return globalThis.__landingAuth; }'),
  '../stores/theme': asModule(`export function useThemeStore() { return { currentTheme: 'dark', applyTheme(name) { globalThis.__preview = name; }, availableThemes: ${JSON.stringify(themeNames)} }; }`),
  '../components/LandingBackdrop.vue': backdrop.url,
  '../components/LandingArt.vue': art.url,
  '../components/LandingShowcase.vue': showcase.url,
  '../components/LandingAlgorithm.vue': algorithm.url
});
const root = node('root');
const app = renderer.createApp(landing.component);
app.component('router-link', { props: ['to'], template: '<a><slot /></a>' });
app.mount(root);
await nextTick();
function countBackdrops() {
  return all(root, element => element.props.class?.split(' ').includes('backdrop')).length;
}
assert.equal(countBackdrops(), 1);
const illustrations = all(root, element => element.props.class?.includes('section-art'));
assert.equal(illustrations.length, 5);
for (let i = 0; i < illustrations.length; i++) {
  const side = i % 2 === 0 ? 'right-full' : 'left-full';
  assert.ok(illustrations[i].props.class.includes(side));
  assert.equal(text(illustrations[i]).trim(), '');
}
const algorithmSection = find(root, element => element.props.id === 'algoritam');
const overviewSection = find(root, element => element.props.id === 'pregled');
const background = find(root, element => element.props.class?.split(' ').includes('backdrop'));
assert.ok(find(overviewSection, element => element.props.href === '#algoritam'));
assert.ok(find(algorithmSection, element => element.props.href === '#pregled'));
assert.ok(!text(algorithmSection).includes('Trenutni prvi članak'));
await click(find(root, element => element.props['aria-label'] === 'Sviđa mi se: Otvoreni kod: alati za razvoj weba'));
assert.ok(text(algorithmSection).includes('Trenutni prvi članak'));
assert.equal(background.props['data-liked'], true);
assert.equal(button(root, 'Grupa Tech').props['aria-pressed'], true);
const ranking = find(algorithmSection, element => element.props['aria-label'] === 'Poredak članaka');
const firstAfter = text(find(ranking, element => element.type === 'li'));
assert.ok(firstAfter.includes('Otvoreni kod'));
await click(button(algorithmSection, 'Prije'));
assert.ok(text(find(ranking, element => element.type === 'li')).includes('Kako gradovi postaju zeleniji'));
await click(button(algorithmSection, 'Poslije'));
assert.equal(text(find(ranking, element => element.type === 'li')), firstAfter);
await click(find(root, element => element.props['aria-label'] === 'Ne sviđa mi se: Otvoreni kod: alati za razvoj weba'));
assert.ok(text(algorithmSection).includes('Slični članci dobivaju manji prioritet.'));
await click(button(root, 'Vrati primjer na početak'));
assert.ok(!text(algorithmSection).includes('Trenutni prvi članak'));
for (const [title, group] of [['Nove priče iz svijeta kulture', 'Kultura'], ['Kako gradovi postaju zeleniji', 'Znanost']]) {
  await click(button(root, 'Spremi članak: ' + title));
  assert.equal(background.props['data-saved'], true);
  assert.equal(button(root, 'Grupa ' + group).props['aria-pressed'], true);
  assert.ok(text(algorithmSection).includes('Poredak je ostao isti.'));
  await click(button(root, 'Vrati primjer na početak'));
  assert.equal(background.props['data-saved'], false);
  assert.equal(button(root, 'Grupa Politika').props['aria-pressed'], true);
}
console.log('PASS: usporedba poretka, reakcije, prijedlozi grupa i reset.');
await click(button(root, 'Prijava'));
const authDialog = find(root, element => element.type === 'dialog' && element.props['aria-labelledby'] === 'auth-title');
assert.equal(authDialog.open, true);
assert.equal(globalThis.document.activeElement.props.id, 'landing-email');
const emailInput = find(root, element => element.props.id === 'landing-email');
const passwordInput = find(root, element => element.props.id === 'landing-password');
emailInput.props['onUpdate:modelValue']('test@example.com');
passwordInput.props['onUpdate:modelValue']('primjer-lozinke');
const authForm = find(root, element => element.type === 'form' && element.props.onSubmit);
const event = { preventDefault() {}, stopPropagation() {} };
const pending = authForm.props.onSubmit(event);
await nextTick();
assert.equal(button(root, 'Pričekaj…').props.disabled, true);
await authForm.props.onSubmit(event);
assert.equal(calls.length, 1);
assert.deepEqual(calls[0], { type: 'login', args: ['test@example.com', 'primjer-lozinke'] });
rejectLogin(new Error('Pogrešni podaci'));
await pending;
await nextTick();
assert.ok(find(root, element => element.props.role === 'alert' && text(element) === 'Pogrešni podaci'));
authDialog.close();
await nextTick();
await click(button(root, 'Registracija →'));
assert.equal(globalThis.document.activeElement.props.id, 'landing-name');
assert.equal(find(root, element => element.props.id === 'landing-password').props.autocomplete, 'new-password');
find(root, element => element.props.id === 'landing-name').props['onUpdate:modelValue']('Test');
find(root, element => element.props.id === 'landing-password').props['onUpdate:modelValue']('nova-lozinka');
await authForm.props.onSubmit(event);
await nextTick();
assert.equal(calls.length, 1, 'Bez prihvaćanja nema registracije.');
const legalCheckbox = find(root, element => element.type === 'input' && element.props.type === 'checkbox');
assert.ok(legalCheckbox.props.required === '' || legalCheckbox.props.required === true);
legalCheckbox.props['onUpdate:modelValue'](true);
await nextTick();
await authForm.props.onSubmit(event);
await nextTick();
assert.deepEqual(calls[1], { type: 'register', args: ['test@example.com', 'nova-lozinka', 'Test', true] });
assert.deepEqual(calls[2], { type: 'route', path: '/' });
assert.equal(all(root, element => element.type === 'button' && element.props['aria-label']?.startsWith('Tema ')).length, 6);
const previewThemeNames = ['nord', 'dracula', 'cupcake', 'retro', 'cyberpunk', 'forest'];
for (const theme of previewThemeNames) {
  assert.ok(themeNames.includes(theme));
  await click(find(root, element => element.props['aria-label'] === `Tema ${theme}`));
  const preview = find(root, element => element.props['data-theme'] && element.props.class?.includes('transition-colors'));
  assert.equal(preview.props['data-theme'], theme);
  assert.equal(globalThis.__preview, theme);
}
await click(button(root, 'Vrati izvornu temu'));
assert.equal(globalThis.__preview, 'dark');
assert.equal(all(root, element => element.type === 'header').length, 0);
const hero = find(root, element => element.type === 'section' && element.props['aria-labelledby'] === 'hero-title');
assert.equal(all(hero, element => element.type === 'button').length, 2);
for (const filename of ['src/views/LandingView.vue', 'src/components/LandingShowcase.vue']) {
  const source = await readFile(new URL('../' + filename, import.meta.url), 'utf8');
  assert.ok(!/Za tebe|Interaktivni primjer|Stvarni algoritam|Uči iz reakcija|bg-linear|gradient/.test(source));
}
const bottomAccess = find(root, element => element.type === 'section' && element.props['aria-label'] === 'Prijava i registracija');
assert.equal(all(bottomAccess, element => element.type === 'button').length, 2);
authDialog.close();
await click(button(bottomAccess, 'Prijava'));
assert.equal(authDialog.open, true);
assert.equal(globalThis.document.activeElement.props.id, 'landing-email');
authDialog.close();
await click(button(bottomAccess, 'Registracija →'));
assert.equal(authDialog.open, true);
assert.equal(globalThis.document.activeElement.props.id, 'landing-name');
const groupFeed = find(root, element => element.props['aria-label'] === 'Primjer vijesti iz odabrane grupe');
assert.ok(text(groupFeed).includes('BBC News'));
assert.ok(!text(groupFeed).includes('TechCrunch'));
await click(button(root, 'Grupa Tech'));
assert.equal(button(root, 'Grupa Tech').props['aria-pressed'], true);
assert.equal(button(root, 'Grupa Politika').props['aria-pressed'], false);
assert.ok(text(groupFeed).includes('TechCrunch'));
assert.ok(!text(groupFeed).includes('BBC News'));
await click(button(root, 'Grupa Politika'));
assert.ok(text(groupFeed).includes('BBC News'));
console.log('PASS: grupe prikazuju samo svoje izvore, promjena grupe radi u oba smjera.');
console.log('PASS: šest tema, pristup iz heroa i s dna stranice, bez headera i gradijenta.');
assert.equal(fetchCalls, 0);
await click(button(root, 'Tema retro'));
app.unmount();
assert.equal(countBackdrops(), 0);
assert.equal(globalThis.__preview, 'dark');
console.log('PASS: gumbi pristupa, fokus, prijava, registracija, greška, blokada duplog slanja, preusmjeravanje i teme.');
