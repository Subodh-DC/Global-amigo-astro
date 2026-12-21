// Site interactions, using standard DOM APIs rather than jQuery.
// The supplied Swiper and WOW libraries retain the original animation behavior.
function initSite() {
  document.querySelectorAll('[data-background]').forEach(element => {
    if (element.dataset.background) element.style.backgroundImage = 'url("' + element.dataset.background + '")';
  });
  document.querySelectorAll('[data-width]').forEach(element => {
    element.style.width = element.dataset.width;
  });
  document.querySelectorAll('[data-bg-color]').forEach(element => {
    element.style.backgroundColor = element.dataset.bgColor;
  });

  const header = document.querySelector('#header-sticky');
  const onScroll = () => header?.classList.toggle('header-sticky', window.scrollY >= 400);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const menu = document.querySelector('.itoffcanvas');
  const overlay = document.querySelector('.body-overlay');
  const open = document.querySelector('.it-menu-bar');
  const close = document.querySelector('.close-btn');
  function setMenu(isOpen) {
    menu?.classList.toggle('opened', isOpen);
    overlay?.classList.toggle('apply', isOpen);
    open?.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) close?.focus();
    else open?.focus();
  }
  open?.addEventListener('click', () => setMenu(true));
  close?.addEventListener('click', () => setMenu(false));
  overlay?.addEventListener('click', () => setMenu(false));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu?.classList.contains('opened')) setMenu(false);
  });

  // Preserve the template's deliberate non-navigating service headings.
  document.querySelectorAll('[onclick="return false;"]').forEach(link => {
    link.removeAttribute('onclick');
    link.addEventListener('click', event => event.preventDefault());
  });

  if (window.WOW) new window.WOW({ mobile: true }).init();

  if (window.Swiper) {
    if (document.querySelector('.it-slider-active')) {
      new window.Swiper('.it-slider-active', {
        speed: 1000,
        slidesPerView: 1,
        loop: true,
        autoplay: true,
        effect: 'fade',
      });
    }
    if (document.querySelector('.it-testimonial-3-active')) {
      new window.Swiper('.it-testimonial-3-active', {
        speed: 1500,
        loop: true,
        slidesPerView: 1,
        spaceBetween: 30,
        autoplay: false,
        pagination: { el: '.it-slider-dots', clickable: true },
        navigation: { prevEl: '.slider-prev', nextEl: '.slider-next' },
      });
    }
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initSite);
else initSite();
