// Monthly/Annual toggle for the Pricing page.
// The HTML shows monthly prices, so the page still works without JavaScript.
(function () {
  var radios = document.querySelectorAll('input[name="billing"]');
  var prices = document.querySelectorAll('.price[data-monthly]');
  var status = document.getElementById('price-status');

  function show(period) {
    prices.forEach(function (price) {
      var amount = price.querySelector('.amount');
      var per = price.querySelector('.per');
      var note = price.nextElementSibling;
      if (period === 'annual') {
        amount.textContent = '$' + price.dataset.annual;
        per.textContent = 'a year';
        if (note) note.textContent = note.dataset.annualNote;
      } else {
        amount.textContent = '$' + price.dataset.monthly;
        per.textContent = 'a month';
        if (note) note.textContent = note.dataset.monthlyNote;
      }
    });
    if (status) {
      status.textContent = period === 'annual'
        ? 'Showing yearly prices.'
        : 'Showing monthly prices.';
    }
  }

  radios.forEach(function (radio) {
    radio.addEventListener('change', function () {
      if (radio.checked) show(radio.value);
    });
  });

  // Keep the prices in step if the browser restored the Annual choice.
  var checked = document.querySelector('input[name="billing"]:checked');
  if (checked) show(checked.value);
})();
