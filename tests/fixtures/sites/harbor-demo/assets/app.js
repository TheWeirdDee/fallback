// Demo behaviour: the "live balances" feature needs a backend API that a static recovery copy does not have.
(function () {
  var el = document.getElementById('status');
  el.textContent = 'Live balances are unavailable in this static copy: they need the original backend service.';
})();
