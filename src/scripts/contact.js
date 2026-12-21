// Contact enquiries submit to the Zoho Pages Function or loopback development adapter.
const form = document.querySelector('#contactForm');
const toast = document.querySelector('#contactToast');
const announcement = document.querySelector('[data-toast-announcement]');
let hideTimer;
function hideToast() {
  clearTimeout(hideTimer);
  if (!toast) return;
  const close = toast.querySelector('.contact-toast-close');
  if (document.activeElement === close) form?.querySelector('button[type="submit"]')?.focus();
  toast.hidden = true;
}
function showToast(state, title, message) {
  if (!toast) return;
  clearTimeout(hideTimer);
  toast.dataset.state = state;
  toast.querySelector('[data-toast-title]').textContent = title;
  toast.querySelector('[data-toast-message]').textContent = message;
  toast.hidden = false;
  if (announcement) announcement.textContent = `${title}. ${message}`;
  if (state !== 'pending') hideTimer = setTimeout(hideToast, state === 'success' ? 6000 : 9000);
}
toast?.querySelector('.contact-toast-close')?.addEventListener('click', hideToast);
if (form) {
  const subject = new URLSearchParams(window.location.search).get('subject')?.trim();
  if (subject) {
    const field = form.querySelector('[name="subject"]');
    const message = form.querySelector('[name="message"]');
    if (field) field.value = 'Enquiry: ' + subject.slice(0, 150);
    if (message && !message.value) message.value = 'I would like more information about ' + subject.slice(0, 150) + '.\n\n';
  }
}

form?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = form.querySelector('button[type="submit"]');
  if (button.disabled) return;
  button.disabled = true;
  form.setAttribute('aria-busy', 'true');
  showToast('pending', 'Sending enquiry', 'Please wait while we submit your message.');
  try {
    const data = new FormData(form);
    const response = await fetch(form.action, { method: 'POST', body: new URLSearchParams(data) });
    const result = await response.json();
    if (response.ok && result.success === true) {
      showToast('success', 'Enquiry submitted', 'Your message has been accepted for delivery. Thank you for contacting Global Amigo.');
      form.reset();
    } else {
      showToast('error', 'Unable to send enquiry', result.message || 'Please try again or contact us directly.');
    }
  } catch {
    showToast('error', 'Unable to send enquiry', 'Something went wrong. Please try again.');
  } finally {
    button.disabled = false;
    form.removeAttribute('aria-busy');
    if (window.turnstile) {
      try { window.turnstile.reset(); } catch { /* widget may not have loaded yet */ }
    }
  }
});
