// Shows a form of Spelthorne Community Tennis on another website and gives it the right height.
// <div data-spelthorne-form="booking" data-key="sct_..."></div>
// <script src="https://YOUR-DOMAIN/embed.js" async></script>
(() => {
  const server = new URL(document.currentScript.src).origin;
  const titles = { enquiry: 'Ask for a free session', booking: 'Book a free session', membership: 'Membership' };

  document.querySelectorAll('[data-spelthorne-form]').forEach((place) => {
    const { spelthorneForm: form, key = '', plan } = place.dataset;
    if (!titles[form] || place.querySelector('iframe')) return;
    const frame = document.createElement('iframe');
    frame.src = `${server}/embed/${form}${form === 'membership' && plan ? `/${encodeURIComponent(plan)}` : ''}?key=${encodeURIComponent(key)}`;
    frame.title = titles[form];
    frame.style.cssText = 'width:100%;height:700px;border:0;display:block';
    place.append(frame);

    // The next page of the form starts at its top, also when the visitor had scrolled down.
    let pages = 0;
    frame.addEventListener('load', () => {
      if (pages++ && frame.getBoundingClientRect().top < 0) frame.scrollIntoView();
    });
  });

  addEventListener('message', (event) => {
    if (event.origin !== server || typeof event.data?.spelthorneForm !== 'number') return;
    document.querySelectorAll('iframe').forEach((frame) => {
      if (frame.contentWindow === event.source) frame.style.height = `${Math.min(event.data.spelthorneForm + 4, 6000)}px`;
    });
  });
})();
