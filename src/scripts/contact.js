// Only runs on the contact page. The Web3Forms access key is a public form key.
const form = document.querySelector('#contactForm');

form?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = form.querySelector('button[type="submit"]');
  const status = form.querySelector('.ajax-response');
  if (button.disabled) return;
  button.disabled = true;
  status.textContent = 'Sending your enquiry…';
  status.classList.remove('success', 'error');
  try {
    const data = new FormData(form);
    data.set('replyto', data.get('email'));
    const response = await fetch(form.action, { method: 'POST', body: data });
    const result = await response.json();
    if (response.ok && result.success) {
      status.classList.add('success');
      status.textContent = 'Your message has been sent successfully.';
      form.reset();
    } else {
      status.classList.add('error');
      status.textContent = result.message || 'Unable to send your enquiry. Please try again.';
    }
  } catch {
    status.classList.add('error');
    status.textContent = 'Something went wrong. Please try again.';
  } finally {
    button.disabled = false;
  }
});
