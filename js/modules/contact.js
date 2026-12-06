import { $, copy } from '../utils/dom.js';
import { CONTACT_EMAIL } from '../data/portfolio-data.js';
import { UI_PROFILE } from '../data/ui-config.js';

export function initContact() {
  const emailLink = $('#contactEmail');
  const linkedinBtn = $('#linkedinBtn');

  if (emailLink) {
    emailLink.href = `mailto:${CONTACT_EMAIL}`;
    emailLink.textContent = CONTACT_EMAIL;
  }
  if (linkedinBtn && UI_PROFILE.linkedin) {
    linkedinBtn.href = UI_PROFILE.linkedin;
  }

  $('#copyEmail').onclick = () => copy(CONTACT_EMAIL, 'Email address copied');

  $('#noteForm').onsubmit = (e) => {
    e.preventDefault();
    const name = $('#nName').value.trim();
    const msg = $('#nMsg').value.trim();
    const topic = $('#nTopic').value;
    const status = $('#nStatus');

    if (!name || !msg) {
      status.textContent = 'Please add your name and a message.';
      return;
    }

    status.textContent = 'Opening your email app. If nothing happens, copy the address above.';
    location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
      `${topic} – from ${name}`
    )}&body=${encodeURIComponent(`Hi Asad,\n\n${msg}\n\n${name}`)}`;
  };
}