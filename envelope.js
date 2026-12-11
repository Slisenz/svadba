{
  const intro = document.querySelector('#envelope-intro');
  const open = intro.querySelector('.envelope-open');
  const returnToEnvelope = document.querySelector('#return-to-envelope');
  const directSection = /^#(?:home|invitation|program|venue)$/.test(location.hash);

  if (typeof intro.showModal === 'function') {
    const heading = document.querySelector('.hero h1');
    let fadeTimer;

    function resetTransition() {
      clearTimeout(fadeTimer);
      intro.classList.remove('is-leaving');
    }

    function showEnvelope() {
      if (intro.open) return;
      resetTransition();
      const initials = [...heading.querySelectorAll('[data-field]')].map(name =>
        Array.from(name.textContent.trim())[0]?.toLocaleUpperCase('ru') ?? ''
      );
      intro.querySelectorAll('.seal-monogram > span').forEach((letter, index) => {
        letter.textContent = initials[index];
      });
      window.scrollTo({top: 0, behavior: 'instant'});
      intro.showModal();
    }

    function revealInvitation() {
      if (!intro.open) return;
      resetTransition();
      intro.close();
      heading.tabIndex = -1;
      heading.focus({preventScroll: true});
    }

    open.addEventListener('click', () => {
      if (intro.classList.contains('is-leaving')) return;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        revealInvitation();
        return;
      }
      intro.classList.add('is-leaving');
      fadeTimer = setTimeout(revealInvitation, 2950);
    });

    intro.addEventListener('animationend', event => {
      if (event.target === intro && event.animationName === 'envelope-reveal') revealInvitation();
    });
    intro.addEventListener('close', resetTransition);
    returnToEnvelope.hidden = false;
    returnToEnvelope.addEventListener('click', showEnvelope);
    if (!directSection) showEnvelope();
  }
}
