/** Checks the enquiry form and sends it in the background. Without this script the form posts normally. */
type Field = HTMLInputElement | HTMLTextAreaElement;

const form = document.querySelector<HTMLFormElement>('form[data-enquiry]');
if (form) {
  form.noValidate = true;
  const status = form.querySelector<HTMLElement>('[data-status]')!;
  const button = form.querySelector<HTMLButtonElement>('[data-submit]')!;
  const fallback = form.querySelector<HTMLTemplateElement>('[data-fallback]')!;
  const fields = [...form.querySelectorAll<Field>('input[required], textarea[required]')];

  const problem = (el: Field): string => {
    const text = el.value.trim();
    if (el.name === 'name') return text ? '' : 'Please enter your name.';
    if (el.name === 'email') {
      if (!text) return 'Please enter your email address.';
      return el.validity.valid ? '' : 'Please enter a valid email address, like name@example.com.';
    }
    if (!text) return 'Please write a short message.';
    return text.length < el.minLength ? `Please write at least ${el.minLength} characters so I know what you need.` : '';
  };
  const check = (el: Field): boolean => {
    const message = problem(el);
    form.querySelector<HTMLElement>(`#${el.id}-err`)!.textContent = message;
    if (message) el.setAttribute('aria-invalid', 'true');
    else el.removeAttribute('aria-invalid');
    return !message;
  };
  fields.forEach((el) => {
    el.addEventListener('blur', () => el.value && check(el));
    el.addEventListener('input', () => el.hasAttribute('aria-invalid') && check(el));
  });

  const show = (text: string, withFallback = false) => {
    status.replaceChildren(text);
    if (withFallback) status.append(' ', fallback.content.cloneNode(true), '.');
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const results = fields.map(check);
    const firstBad = fields[results.indexOf(false)];
    if (firstBad) {
      show('Please fix the highlighted fields and send again.');
      firstBad.focus();
      return;
    }
    button.disabled = true;
    button.textContent = 'Sending...';
    show('Sending your enquiry...');
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error('rejected');
      const chosen = form.querySelector('select')!.value;
      form.reset();
      form.querySelector('select')!.value = chosen;
      show('Thank you. Your message has been sent. I will reply by email or WhatsApp.');
      button.textContent = 'Sent';
    } catch {
      show('Sorry, that did not send. Your message is still in the form. You can try again, or reach me on', true);
      button.disabled = false;
      button.textContent = 'Send enquiry';
    }
  });
}
