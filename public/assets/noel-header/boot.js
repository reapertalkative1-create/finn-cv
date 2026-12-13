/* First paint runs under Worker CSP: same-origin external script, no inline JavaScript. */
(function () {
  'use strict';
  const root = document.documentElement;
  const state = { expired: false, finish };
  let timer;
  function finish() {
    clearTimeout(timer);
    root.classList.remove('nh103-boot');
  }
  window.FinnieHeaderBoot = state;
  timer = setTimeout(() => {
    state.expired = true;
    finish();
  }, 12000);
})();
