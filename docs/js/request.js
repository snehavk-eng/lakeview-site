// Request Service form: checks the fields, then opens the visitor's email app
// with a message to requests@example.com. Nothing is stored or sent anywhere else.
(function () {
  var TO = 'requests@example.com';

  var form = document.getElementById('request-form');
  if (!form) return;

  var summary = document.getElementById('form-summary');
  var summaryList = document.getElementById('form-summary-list');
  var status = document.getElementById('form-status');
  var serviceSelect = document.getElementById('service');
  var dateInput = document.getElementById('date');

  // Today's date as YYYY-MM-DD in the visitor's own time zone.
  function today() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }
  dateInput.min = today();

  // Pick the service from a link such as request.html?service=plumbing
  var wanted = new URLSearchParams(window.location.search).get('service');
  if (wanted && serviceSelect.querySelector('option[value="' + CSS.escape(wanted) + '"]')) {
    serviceSelect.value = wanted;
  }

  var checks = [
    { id: 'name', test: function (v) { return v.trim() !== ''; }, message: 'Please enter your name.' },
    {
      id: 'phone',
      test: function (v) { return v.replace(/\D/g, '').length >= 10; },
      message: 'Please enter a phone number with area code, like (303) 555-0199.'
    },
    {
      id: 'email',
      test: function (v) { return v.trim() === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()); },
      message: 'Please enter an email address like name@example.com, or leave it blank.'
    },
    { id: 'address', test: function (v) { return v.trim() !== ''; }, message: 'Please enter the address where the work is needed.' },
    { id: 'service', test: function (v) { return v !== ''; }, message: 'Please choose a type of service.' },
    {
      id: 'date',
      test: function (v) { return v === '' || v >= today(); },
      message: 'Please choose today or a later date, or leave it blank.'
    },
    { id: 'details', test: function (v) { return v.trim() !== ''; }, message: 'Please tell us what the problem is.' }
  ];

  function setError(field, message) {
    var error = document.getElementById(field.id + '-error');
    if (message) {
      field.setAttribute('aria-invalid', 'true');
      error.textContent = message;
    } else {
      field.removeAttribute('aria-invalid');
      error.textContent = '';
    }
  }

  function validate() {
    var problems = [];
    checks.forEach(function (check) {
      var field = document.getElementById(check.id);
      var ok = check.test(field.value);
      setError(field, ok ? '' : check.message);
      if (!ok) problems.push({ id: check.id, message: check.message });
    });
    return problems;
  }

  function showSummary(problems) {
    summaryList.innerHTML = '';
    problems.forEach(function (p) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = '#' + p.id;
      a.textContent = p.message;
      a.addEventListener('click', function (event) {
        event.preventDefault();
        document.getElementById(p.id).focus();
      });
      li.appendChild(a);
      summaryList.appendChild(li);
    });
    summary.hidden = false;
    summary.focus();
  }

  // Clear a field's error as soon as it is fixed.
  checks.forEach(function (check) {
    var field = document.getElementById(check.id);
    var eventName = field.tagName === 'SELECT' ? 'change' : 'input';
    field.addEventListener(eventName, function () {
      if (field.getAttribute('aria-invalid') === 'true' && check.test(field.value)) {
        setError(field, '');
      }
    });
  });

  function formatDate(value) {
    if (!value) return 'No preference';
    var parts = value.split('-');
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  }

  function buildEmail() {
    var get = function (id) { return document.getElementById(id).value.trim(); };
    var serviceName = serviceSelect.options[serviceSelect.selectedIndex].text;
    var subject = 'Service request: ' + serviceName + ' - ' + get('name');
    var body = [
      'Hello Lakeview Home Services,',
      '',
      'I would like to request service.',
      '',
      'Name: ' + get('name'),
      'Phone: ' + get('phone'),
      'Email: ' + (get('email') || 'Not given'),
      'Address: ' + get('address'),
      'Service: ' + serviceName,
      'Preferred date: ' + formatDate(get('date')),
      '',
      'What the problem is:',
      get('details'),
      '',
      'Thank you.'
    ].join('\r\n');
    return 'mailto:' + TO +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(body);
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    status.textContent = '';

    var problems = validate();
    if (problems.length) {
      showSummary(problems);
      return;
    }
    summary.hidden = true;

    window.location.href = buildEmail();

    status.innerHTML = '';
    var p1 = document.createElement('p');
    p1.textContent = 'Your email app should now open with your request filled in. Check the details and press send to finish.';
    var p2 = document.createElement('p');
    p2.style.marginBottom = '0';
    p2.innerHTML = 'If nothing opened, call us at <a href="tel:+13035550199">(303) 555-0199</a> or email <a href="mailto:requests@example.com">requests@example.com</a>.';
    status.appendChild(p1);
    status.appendChild(p2);
  });
})();
