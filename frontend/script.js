// For deployment, replace this with your FastAPI server's HTTPS address.
const API_BASE = 'https://stillwater-r5pq.onrender.com';
const $ = (id) => document.getElementById(id);
const form = $('checkin');
const pages = [...form.querySelectorAll('section')];
const choices = {
  gender: ['Select gender', 'Male', 'Female'],
  academic_level: ['Select academic level', 'High School', 'Undergraduate', 'Graduate'],
  most_used_platform: [
    'Select platform',
    'Facebook',
    'Instagram',
    'KakaoTalk',
    'LINE',
    'LinkedIn',
    'Snapchat',
    'TikTok',
    'Twitter',
    'VKontakte',
    'WeChat',
    'WhatsApp',
    'YouTube',
  ],
  purpose_of_use: ['Select purpose', 'Education', 'Entertainment', 'Networking', 'News'],
  stress_level: ['Select stress level', 'Low', 'Medium', 'High', 'Very High'],
};
for (const [key, [placeholder, ...values]] of Object.entries(choices)) {
  const field = form.elements[key];
  const hint = new Option(placeholder, '', true, true);
  hint.disabled = true;
  field.add(hint);
  values.forEach((value) => field.add(new Option(value, value)));
}
const countries = [
  'India',
  'USA',
  'Canada',
  'Australia',
  'UK',
  'Germany',
  'Mexico',
  'Turkey',
  'France',
  'Other',
];
countries.forEach((value) => $('countries').append(new Option(value, value)));
$('about').onclick = () => document.querySelector('dialog').showModal();
let step = 0;
function show(index, focus = true) {
  step = index;
  $('steps').hidden = false;
  $('result').hidden = true;
  $('error').textContent = '';
  pages.forEach((page, i) => {
    page.hidden = i !== step;
    page.querySelectorAll('input,select').forEach((field) => (field.disabled = page.hidden));
  });
  document.querySelector('nav').innerHTML = ['Profile', 'Habits', 'Routine']
    .map(
      (label, i) =>
        `<span class="${i === step ? 'active' : i < step ? 'done' : ''}" ${i === step ? 'aria-current="step"' : ''}><b>${i < step ? '✓' : i + 1}</b>${label}</span>`,
    )
    .join('<em></em>');
  $('back').hidden = !step;
  $('next').textContent = step === 2 ? 'Get my score' : 'Continue';
  if (focus) pages[index].querySelector('h2').focus();
}
show(0, false);
$('back').onclick = () => show(step - 1);
$('edit').onclick = () => show(0);
$('reset').onclick = () => {
  form.reset();
  show(0);
};
const country = form.elements.country;
country.oninput = () => country.setCustomValidity('');
form.onsubmit = async (event) => {
  event.preventDefault();
  if (step < 2) return show(step + 1);
  if ($('next').disabled) return;
  const payload = {};
  for (const field of form.querySelectorAll('input,select')) {
    payload[field.name] = field.type === 'number' ? field.valueAsNumber : field.value.trim();
  }
  const aliases = {
    'united states': 'USA',
    'united states of america': 'USA',
    us: 'USA',
    'united kingdom': 'UK',
  };
  const key = payload.country.toLowerCase();
  payload.country =
    countries.find((c) => c.toLowerCase() === key) ||
    (Object.hasOwn(aliases, key) ? aliases[key] : payload.country);
  $('error').textContent = '';
  $('next').textContent = 'Calculating';
  form.querySelectorAll('button,input,select').forEach((el) => (el.disabled = true));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  try {
    const res = await fetch(API_BASE + '/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const detail = data?.detail?.[0];
      $('error').textContent =
        res.status === 422 && detail?.msg
          ? detail.loc.at(-1).replaceAll('_', ' ') + ': ' + detail.msg
          : 'Prediction failed (HTTP ' + res.status + '). Check the API terminal and try again.';
      return;
    }
    const score = data?.predicted_mental_health_score;
    if (!Number.isFinite(score)) {
      $('error').textContent =
        'The API did not return a numeric score. Check the response and try again.';
      return;
    }
    document.querySelector('strong').textContent = score.toFixed(2);
    $('steps').hidden = true;
    $('result').hidden = false;
    $('result').querySelector('h2').focus();
  } catch (error) {
    $('error').textContent =
      error.name === 'AbortError'
        ? 'The request timed out. Please try again.'
        : 'Cannot reach ' + API_BASE + '. Check that FastAPI is running and try again.';
  } finally {
    clearTimeout(timer);
    $('next').disabled = $('back').disabled = false;
    pages[step].querySelectorAll('input,select').forEach((el) => (el.disabled = false));
    $('next').textContent = 'Get my score';
  }
};

// Only the theme preference is saved. Switching keeps the form intact.
const themeButton = document.getElementById('theme');
function setTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  themeButton.setAttribute('aria-pressed', String(dark));
  themeButton.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
}
setTheme(document.documentElement.dataset.theme === 'dark');
themeButton.addEventListener('click', () => {
  setTheme(document.documentElement.dataset.theme !== 'dark');
  try {
    localStorage.setItem('stillwater.theme', document.documentElement.dataset.theme);
  } catch {} // The toggle still works without storage.
});
