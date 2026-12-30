import { $, copy } from '../utils/dom.js';
import { CONTACT_EMAIL } from '../data/portfolio-data.js';
import { UI_PROFILE } from '../data/ui-config.js';

export function initContact() {
  const emailLink = $('#contactEmail');
  const linkedinBtn = $('#linkedinBtn');
  const copyBtn = $('#copyEmail');
  const noteForm = $('#noteForm');

  if (emailLink && CONTACT_EMAIL) {
    emailLink.href = `mailto:${CONTACT_EMAIL}`;
    emailLink.textContent = CONTACT_EMAIL;
  }
  if (linkedinBtn && UI_PROFILE?.linkedin) {
    linkedinBtn.href = UI_PROFILE.linkedin;
  }

  if (copyBtn && CONTACT_EMAIL) {
    copyBtn.onclick = () => copy(CONTACT_EMAIL, 'Email address copied');
  }

  if (noteForm) {
    noteForm.onsubmit = (e) => {
      e.preventDefault();
      const name = ($('#nName')?.value || '').trim();
      const msg = ($('#nMsg')?.value || '').trim();
      const topic = $('#nTopic')?.value || 'Portfolio inquiry';
      const status = $('#nStatus');

      if (!name || !msg) {
        if (status) status.textContent = 'Please add your name and a message.';
        return;
      }

      if (status) {
        status.textContent = 'Opening your email app. If nothing happens, copy the address above.';
      }
      const subject = encodeURIComponent(`${topic} – from ${name}`);
      const body = encodeURIComponent(`Hi Asad,\n\n${msg}\n\n${name}`);
      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
    };
  }
}