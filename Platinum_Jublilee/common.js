(function () {
  const cfg = window.APP_CONFIG || {};

  document.querySelectorAll('[data-bind]').forEach((el) => {
    const value = cfg[el.dataset.bind];
    if (value) el.textContent = value;
  });

  if (cfg.SCHOOL_NAME) {
    document.title = document.title.replace('Platinum Jubilee', `${cfg.SCHOOL_NAME} Platinum Jubilee`);
  }

  if (!cfg.APPS_SCRIPT_URL) {
    const warn = document.getElementById('configWarning');
    if (warn) warn.hidden = false;
  }
})();
