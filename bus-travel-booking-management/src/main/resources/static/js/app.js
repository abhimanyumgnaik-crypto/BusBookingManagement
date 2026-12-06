const API_URL = '/api/v1/bus-bookings';
const BUS_API_URL = '/api/v1/buses';

const $ = (id) => document.getElementById(id);
const form = $('bookingForm');
let allBookings = [];
let buses = [];
let occupiedSeats = new Set();
let seatRequestId = 0;
let busRequestId = 0;
let seatAvailabilityReady = false;
let editOriginalDate = '';

// ---------- validation patterns (same rules as the server) ----------
const NAME_RE = /^\p{L}[\p{L} .'-]*$/u;
const CITY_RE = /^\p{L}[\p{L} .-]*$/u;
const BUS_RE = /^[A-Za-z0-9][A-Za-z0-9 -]*$/;

// ---------- city list for autocomplete ----------
const CITIES = [
  'Adoni','Agra','Ahmedabad','Ajmer','Alappuzha','Aland','Alnavar','Amaravati','Amritsar','Anantapur','Arsikere','Aurangabad',
  'Badami','Bagalkote','Bagepalli','Bailhongal','Ballari','Bangalore','Bantwal','Bapatla','Basavakalyan','Belagavi','Belgaum',
  'Bellary','Bellare','Bengaluru','Bhadravati','Bhatkal','Bhopal','Bhubaneswar','Bidar','Bijapur','Byndoor',
  'Chamarajanagar','Chandigarh','Channapatna','Chennai','Chikkaballapur','Chikkamagaluru','Chikmagalur','Chitradurga','Coimbatore','Coorg','Cuddalore',
  'Davangere','Dandeli','Dehradun','Delhi','Dharwad','Dharmasthala','Dindigul',
  'Erode','Ernakulam',
  'Gadag','Gangavathi','Gokarna','Goa','Gokak','Guntur','Gulbarga','Guwahati',
  'Hampi','Harihar','Hassan','Haveri','Hosapete','Hosur','Hubballi','Hubli','Hunsur','Hyderabad',
  'Indore','Ilkal',
  'Jaipur','Jamkhandi','Jodhpur',
  'Kalaburagi','Kannur','Kanyakumari','Karwar','Kasaragod','Kochi','Kodagu','Kolar','Kolhapur','Kollam','Kolkata','Koppal','Kota','Kozhikode','Kudremukh','Kumta','Kundapura',
  'Lucknow','Lonavala',
  'Madikeri','Madurai','Malpe','Malvan','Mandya','Mangalore','Mangaluru','Manipal','Margao','Mudabidri','Mudhol','Mumbai','Munnar','Mysore','Mysuru',
  'Nagpur','Nanjangud','Nashik','Nellore','Nipani',
  'Panaji','Pandharpur','Patna','Pondicherry','Puttur','Pune',
  'Raichur','Rajkot','Ramanagara','Ranebennur','Ratnagiri',
  'Sagara','Salem','Satara','Shimoga','Shivamogga','Shirdi','Sirsi','Solapur','Sringeri','Srirangapatna','Sullia','Surat','Surathkal',
  'Tirupati','Tiruchirappalli','Thiruvananthapuram','Thrissur','Tumakuru','Tumkur','Tirthahalli',
  'Udupi','Ujire','Ullal',
  'Vijayapura','Vijayawada','Visakhapatnam','Vellore',
  'Yadgir','Yellapur','Yelahanka'
];
const POPULAR = [
  'Bangalore','Bengaluru','Belagavi','Ballari','Bagalkote','Badami','Bidar',
  'Mangalore','Mangaluru','Mysore','Mysuru','Udupi','Hubballi','Dharwad','Shivamogga',
  'Kalaburagi','Vijayapura','Goa','Hyderabad','Chennai','Mumbai','Pune','Kochi','Delhi'
];

// ---------- helpers ----------
function todayStr() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

function escapeHtml(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function showAlert(message, type = 'success') {
  const box = $('alertBox');
  box.innerHTML = `<div class="alert alert-${type} alert-dismissible fade show shadow-sm" role="alert">
      ${escapeHtml(message)}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  setTimeout(() => { box.innerHTML = ''; }, 5000);
}

function setLoading(on) { $('loader').style.display = on ? 'inline-block' : 'none'; }

function selectedBus() {
  const number = $('busNumber').value.toUpperCase();
  return buses.find((bus) => bus.busNumber.toUpperCase() === number);
}

function updateSeatBadge() {
  const badge = $('seatSelectionBadge');
  const seat = $('seatNumber').value;
  if (seat) {
    badge.textContent = `Seat #${seat} Selected`;
    badge.classList.add('active');
  } else {
    badge.textContent = 'No seat selected';
    badge.classList.remove('active');
  }
  refreshFareDisplay();
}

function refreshFareDisplay() {
  const bus = selectedBus();
  const seat = $('seatNumber').value;
  $('ticketFare').value = bus ? Number(bus.farePerSeat).toFixed(2) : '';
  if ($('fareBusTag')) {
    $('fareBusTag').textContent = bus ? bus.busNumber : 'NO BUS';
  }
  if ($('fareMetaText')) {
    if (bus && seat) {
      $('fareMetaText').textContent = `${bus.busNumber} · Seat #${seat} · ₹${Number(bus.farePerSeat).toFixed(2)}/seat`;
    } else if (bus) {
      $('fareMetaText').textContent = `${bus.busNumber} · Choose a seat above`;
    } else {
      $('fareMetaText').textContent = 'Select a bus & seat to calculate fare';
    }
  }
}

function renderSeatMap() {
  const map = $('seatMap');
  map.replaceChildren();
  const selected = Number($('seatNumber').value);
  updateSeatBadge();

  for (let rowNumber = 0; rowNumber < 13; rowNumber += 1) {
    const row = document.createElement('div');
    row.className = 'seat-row';
    const left = document.createElement('div');
    left.className = 'seat-pair';
    const aisle = document.createElement('div');
    aisle.className = 'seat-aisle';
    aisle.textContent = `R${rowNumber + 1}`;
    aisle.setAttribute('aria-hidden', 'true');
    const right = document.createElement('div');
    right.className = 'seat-pair';

    for (let position = 1; position <= 4; position += 1) {
      const number = rowNumber * 4 + position;
      if (number > 50) continue;
      const button = document.createElement('button');
      const booked = occupiedSeats.has(number);
      button.type = 'button';
      button.className = `seat-button${booked ? ' booked' : number === selected ? ' selected' : ''}`;
      button.textContent = String(number);
      button.setAttribute('aria-label', `Seat ${number}${booked ? ', booked' : number === selected ? ', selected' : ', available'}`);
      button.setAttribute('aria-pressed', String(number === selected));
      button.title = booked ? 'Already booked' : `Select seat ${number}`;
      button.disabled = booked;
      (position <= 2 ? left : right).appendChild(button);
    }

    row.append(left, aisle, right);
    map.appendChild(row);
  }
}

async function refreshSeatMap() {
  const requestId = ++seatRequestId;
  const bus = $('busNumber').value;
  const travelDate = $('travelDate').value;
  occupiedSeats = new Set();
  seatAvailabilityReady = false;
  $('seatMap').replaceChildren();
  $('seatStatus').classList.remove('text-danger');
  updateSeatBadge();

  if (!bus || !travelDate) {
    $('seatStatus').textContent = 'Select a bus to view available seats.';
    return;
  }

  $('seatStatus').textContent = 'Loading seat map...';
  const params = new URLSearchParams({ busNumber: bus, travelDate });
  if ($('bookingId').value) params.set('excludeBookingId', $('bookingId').value);

  try {
    const booked = await apiRequest(`${API_URL}/seats?${params}`);
    if (requestId !== seatRequestId) return;
    occupiedSeats = new Set(booked);
    seatAvailabilityReady = true;
    $('seatStatus').textContent = `${50 - occupiedSeats.size} seats available · ${occupiedSeats.size} booked`;
    renderSeatMap();
  } catch (error) {
    if (requestId !== seatRequestId) return;
    $('seatStatus').textContent = `Could not load seats: ${error.message}`;
    $('seatStatus').classList.add('text-danger');
  }
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, options);
  if (response.status === 204) return null;
  let data = null;
  const text = await response.text();
  if (text) { try { data = JSON.parse(text); } catch (e) { data = null; } }
  if (!response.ok) {
    let msg = (data && data.message) || `Request failed (HTTP ${response.status})`;
    if (data && data.details) msg += ': ' + Object.values(data.details).join('; ');
    throw new Error(msg);
  }
  return data;
}

// ---------- block invalid characters while typing ----------
function restrictInput(id, removeRegex) {
  const el = $(id);
  el.addEventListener('input', () => {
    const cleaned = el.value.replace(removeRegex, '');
    if (cleaned !== el.value) el.value = cleaned;
  });
}
const NOT_NAME_CHARS = /[^\p{L} .'-]/gu;
const NOT_CITY_CHARS = /[^\p{L} .-]/gu;
const NOT_BUS_CHARS = /[^A-Za-z0-9 -]/g;

['passengerName', 'rPassenger'].forEach((id) => restrictInput(id, NOT_NAME_CHARS));
['source', 'destination', 'rSource', 'rDest'].forEach((id) => restrictInput(id, NOT_CITY_CHARS));
restrictInput('fareBusNumber', NOT_BUS_CHARS);

// ---------- city autocomplete ----------
function attachAutocomplete(id) {
  const input = $(id);
  const list = document.createElement('div');
  list.className = 'ac-list';
  list.style.display = 'none';
  input.parentElement.appendChild(list);
  input.setAttribute('autocomplete', 'off');

  let items = [];
  let active = -1;

  const hide = () => { list.style.display = 'none'; active = -1; };

  const rank = (a, b) =>
    (POPULAR.includes(b) - POPULAR.includes(a)) || a.localeCompare(b);

  function render() {
    const q = input.value.trim().toLowerCase();
    if (!q) { hide(); return; }
    const starts = CITIES.filter((c) => c.toLowerCase().startsWith(q)).sort(rank);
    const contains = CITIES.filter((c) => !c.toLowerCase().startsWith(q) && c.toLowerCase().includes(q)).sort(rank);
    items = [...starts, ...contains].slice(0, 15);
    if (!items.length || (items.length === 1 && items[0].toLowerCase() === q)) { hide(); return; }
    list.innerHTML = items.map((c, i) => {
      const label = c.toLowerCase().startsWith(q)
        ? `<strong>${c.slice(0, q.length)}</strong>${c.slice(q.length)}`
        : c;
      return `<div class="ac-item" data-i="${i}">${label}</div>`;
    }).join('');
    list.style.display = 'block';
    active = -1;
  }

  function setActive(n) {
    const nodes = list.querySelectorAll('.ac-item');
    nodes.forEach((x) => x.classList.remove('active'));
    if (n >= 0 && nodes[n]) {
      nodes[n].classList.add('active');
      nodes[n].scrollIntoView({ block: 'nearest' });
    }
    active = n;
  }

  function choose(city) {
    input.value = city;
    input.classList.remove('is-invalid');
    hide();
  }

  input.addEventListener('input', render);
  input.addEventListener('focus', render);
  input.addEventListener('blur', hide);

  list.addEventListener('mousedown', (e) => {
    e.preventDefault();
    const row = e.target.closest('.ac-item');
    if (row) choose(items[Number(row.dataset.i)]);
  });

  input.addEventListener('keydown', (e) => {
    const open = list.style.display === 'block';
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) render();
      if (items.length) setActive((active + 1) % items.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (items.length) setActive((active - 1 + items.length) % items.length);
    } else if (e.key === 'Enter' && open && active >= 0) {
      e.preventDefault();
      choose(items[active]);
    } else if (e.key === 'Escape') {
      hide();
    }
  });
}
['source', 'destination', 'rSource', 'rDest'].forEach(attachAutocomplete);

// ---------- rendering ----------
function renderTable(list, emptyMsg = 'No bookings found.') {
  const body = $('bookingTableBody');
  if (!list.length) {
    body.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-4">${escapeHtml(emptyMsg)}</td></tr>`;
    return;
  }
  body.innerHTML = list.map((b) => `
    <tr>
      <td class="fw-semibold text-muted">#${b.bookingId}</td>
      <td class="fw-semibold">${escapeHtml(b.passengerName)}</td>
      <td><span class="badge text-bg-light border">${escapeHtml(b.busNumber)}</span></td>
      <td class="text-nowrap">${escapeHtml(b.source)} <span class="text-muted mx-1">&rarr;</span> ${escapeHtml(b.destination)}</td>
      <td class="text-nowrap">${escapeHtml(b.travelDate)}</td>
      <td><span class="badge text-bg-success-subtle text-success border border-success-subtle">${b.seatNumber}</span></td>
      <td class="fw-semibold text-nowrap">₹${Number(b.ticketFare).toFixed(2)}</td>
      <td class="text-end text-nowrap">
        <div class="action-btns">
          <button class="btn btn-sm btn-outline-primary px-2" data-action="edit" data-id="${b.bookingId}">Edit</button>
          <button class="btn btn-sm btn-outline-danger px-2" data-action="cancel" data-id="${b.bookingId}">Cancel</button>
        </div>
      </td>
    </tr>`).join('');
}

function updateStats() {
  const today = todayStr();
  $('statTotal').textContent = allBookings.length;
  $('statToday').textContent = allBookings.filter((b) => b.travelDate === today).length;
  $('statUpcoming').textContent = allBookings.filter((b) => b.travelDate > today).length;
}

// ---------- data loading ----------
async function loadBuses(selectedBusNumber = $('busNumber').value) {
  const requestId = ++busRequestId;
  const select = $('busNumber');
  const travelDate = $('travelDate').value;
  buses = [];
  $('busAvailability').classList.remove('text-danger');
  select.value = '';
  select.disabled = true;
  refreshFareDisplay();

  if (!travelDate) {
    select.innerHTML = '<option value="">Select date first</option>';
    $('busAvailability').textContent = 'Choose a journey date to load available buses.';
    await refreshSeatMap();
    return;
  }

  select.innerHTML = '<option value="">Loading buses...</option>';
  $('busAvailability').textContent = 'Checking available buses...';
  const params = new URLSearchParams({ travelDate });
  if ($('bookingId').value) params.set('excludeBookingId', $('bookingId').value);

  try {
    const available = await apiRequest(`${BUS_API_URL}/available?${params}`);
    if (requestId !== busRequestId) return;
    buses = available;
    $('statFleet').textContent = buses.length;
    if (!buses.length) {
      select.innerHTML = '<option value="">No buses available</option>';
      $('busAvailability').textContent = 'No buses available for this date. Click "+ Add Bus" to register one.';
    } else {
      select.innerHTML = '<option value="">Choose a bus</option>' + buses.map((bus) =>
        `<option value="${escapeHtml(bus.busNumber)}">${escapeHtml(bus.busNumber)} · ₹${Number(bus.farePerSeat).toFixed(0)} (${bus.availableSeats} seats)</option>`
      ).join('');
      $('busAvailability').textContent = `${buses.length} bus${buses.length === 1 ? '' : 'es'} available on ${travelDate}.`;
      const match = buses.find((bus) => bus.busNumber.toUpperCase() === selectedBusNumber.toUpperCase());
      select.value = match ? match.busNumber : (buses.length === 1 ? buses[0].busNumber : '');
      select.disabled = false;
    }
    refreshFareDisplay();
    await refreshSeatMap();
  } catch (error) {
    if (requestId !== busRequestId) return;
    select.innerHTML = '<option value="">Error loading buses</option>';
    $('busAvailability').textContent = `Could not load buses: ${error.message}`;
    $('busAvailability').classList.add('text-danger');
    await refreshSeatMap();
    throw error;
  }
}

async function loadAll() {
  setLoading(true);
  try {
    allBookings = await apiRequest(API_URL);
    renderTable(allBookings);
    updateStats();
    $('tableTitle').textContent = `All Bookings (${allBookings.length})`;
  } catch (e) {
    showAlert(e.message, 'danger');
  } finally { setLoading(false); }
}

async function runReport(path, params, title, emptyMsg) {
  setLoading(true);
  try {
    const data = await apiRequest(`${API_URL}/reports/${path}?${new URLSearchParams(params)}`);
    $('tableTitle').textContent = `${title} (${data.length})`;
    renderTable(data, emptyMsg);
  } catch (e) {
    showAlert(e.message, 'danger');
  } finally { setLoading(false); }
}

// ---------- form ----------
function clearValidation() {
  form.querySelectorAll('.form-control, .form-select').forEach((el) => el.classList.remove('is-invalid'));
  $('seatStatus').classList.remove('text-danger');
}

function validateForm() {
  clearValidation();
  let ok = true;
  const v = (id) => $(id).value.trim().replace(/\s+/g, ' ');

  function fail(id, msg) {
    const el = $(id);
    el.classList.add('is-invalid');
    const fb = el.parentElement.querySelector('.invalid-feedback');
    if (fb) fb.textContent = msg;
    ok = false;
  }

  if (!v('source')) fail('source', 'Origin city is required.');
  else if (!CITY_RE.test(v('source'))) fail('source', 'Use letters only (no numbers).');

  if (!v('destination')) fail('destination', 'Destination city is required.');
  else if (!CITY_RE.test(v('destination'))) fail('destination', 'Use letters only (no numbers).');
  else if (v('source') && v('source').toLowerCase() === v('destination').toLowerCase())
    fail('destination', 'Origin and destination must be different.');

  if (!v('passengerName')) fail('passengerName', 'Passenger name is required.');
  else if (v('passengerName').length < 2 || !NAME_RE.test(v('passengerName')))
    fail('passengerName', 'Use letters only (no numbers), at least 2 characters.');

  if (!selectedBus()) fail('busNumber', 'Please select an available bus.');

  const keepingOldDate = $('bookingId').value && v('travelDate') === editOriginalDate;
  if (!v('travelDate'))
    fail('travelDate', 'Travel date is required.');
  else if (v('travelDate') < todayStr() && !keepingOldDate)
    fail('travelDate', 'Travel date must be today or later.');

  const seat = Number(v('seatNumber'));
  if (!v('seatNumber') || !Number.isInteger(seat) || seat < 1 || seat > 50 || occupiedSeats.has(seat)) {
    $('seatStatus').textContent = 'Please click an available seat in the seat layout.';
    $('seatStatus').classList.add('text-danger');
    ok = false;
  }
  if (!seatAvailabilityReady) {
    $('seatStatus').textContent = 'Please select a bus first to load seats.';
    $('seatStatus').classList.add('text-danger');
    ok = false;
  }

  if (!selectedBus() || !(Number(v('ticketFare')) > 0)) {
    $('ticketFare').classList.add('is-invalid');
    ok = false;
  }

  return ok;
}

function resetForm() {
  form.reset();
  clearValidation();
  $('bookingId').value = '';
  editOriginalDate = '';
  $('travelDate').min = todayStr();
  $('travelDate').value = todayStr();
  $('formTitle').textContent = 'Book Bus Ticket';
  $('submitBtn').innerHTML = '<i class="bi bi-ticket-perforated-fill me-2"></i>Confirm &amp; Book Ticket';
  loadBuses('').catch(() => {});
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validateForm()) return;
  const clean = (id) => $(id).value.trim().replace(/\s+/g, ' ');
  const id = $('bookingId').value;
  const payload = {
    passengerName: clean('passengerName'),
    busNumber: clean('busNumber'),
    source: clean('source'),
    destination: clean('destination'),
    travelDate: $('travelDate').value,
    seatNumber: Number($('seatNumber').value),
    ticketFare: Number($('ticketFare').value)
  };
  setLoading(true);
  try {
    await apiRequest(id ? `${API_URL}/${id}` : API_URL, {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    showAlert(id ? `Booking #${id} updated successfully.` : 'Ticket booked successfully!');
    resetForm();
    await loadAll();
  } catch (err) {
    showAlert(err.message, 'danger');
  } finally { setLoading(false); }
});

$('resetBtn').addEventListener('click', resetForm);

$('swapBtn').addEventListener('click', () => {
  const temp = $('source').value;
  $('source').value = $('destination').value;
  $('destination').value = temp;
});

$('busNumber').addEventListener('change', () => {
  clearValidation();
  $('seatNumber').value = '';
  refreshFareDisplay();
  refreshSeatMap();
});

$('travelDate').addEventListener('change', () => {
  clearValidation();
  $('seatNumber').value = '';
  $('busNumber').value = '';
  loadBuses('').catch((error) => showAlert(error.message, 'danger'));
});

$('seatMap').addEventListener('click', (event) => {
  const button = event.target.closest('.seat-button:not(:disabled)');
  if (!button) return;
  $('seatNumber').value = button.textContent;
  $('seatStatus').classList.remove('text-danger');
  renderSeatMap();
});

$('busFareModal').addEventListener('show.bs.modal', () => {
  $('fareBusNumber').value = $('busNumber').value;
  const bus = selectedBus();
  $('farePerSeat').value = bus ? Number(bus.farePerSeat).toFixed(2) : '';
});

$('busFareForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const number = $('fareBusNumber').value.trim().replace(/\s+/g, ' ');
  const fare = Number($('farePerSeat').value);
  $('fareBusNumber').classList.toggle('is-invalid', number.length < 4 || !BUS_RE.test(number));
  $('farePerSeat').classList.toggle('is-invalid', !(fare > 0));
  if (number.length < 4 || !BUS_RE.test(number) || !(fare > 0)) return;

  try {
    const saved = await apiRequest(BUS_API_URL, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ busNumber: number, farePerSeat: fare })
    });
    if (!$('travelDate').value) {
      $('travelDate').value = todayStr();
    }
    await loadBuses(saved.busNumber);
    $('busFareForm').reset();
    $('fareBusNumber').classList.remove('is-invalid');
    $('farePerSeat').classList.remove('is-invalid');
    bootstrap.Modal.getOrCreateInstance($('busFareModal')).hide();
    showAlert(`Bus ${saved.busNumber} saved with fare ₹${Number(saved.farePerSeat).toFixed(2)}.`);
  } catch (error) {
    showAlert(error.message, 'danger');
  }
});

// ---------- table actions ----------
$('bookingTableBody').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const id = btn.dataset.id;
  if (btn.dataset.action === 'edit') {
    try {
      const b = await apiRequest(`${API_URL}/${id}`);
      clearValidation();
      $('bookingId').value = b.bookingId;
      $('passengerName').value = b.passengerName;
      $('source').value = b.source;
      $('destination').value = b.destination;
      editOriginalDate = b.travelDate;
      $('travelDate').removeAttribute('min');
      $('travelDate').value = b.travelDate;
      await loadBuses(b.busNumber);
      $('seatNumber').value = b.seatNumber;
      renderSeatMap();
      $('formTitle').textContent = `Edit Booking #${b.bookingId}`;
      $('submitBtn').innerHTML = '<i class="bi bi-save2 me-1"></i>Update Ticket';
      $('bookingFormCard').scrollIntoView({ behavior: 'smooth' });
    } catch (err) { showAlert(err.message, 'danger'); }
  } else if (btn.dataset.action === 'cancel') {
    if (!confirm(`Cancel booking #${id}?`)) return;
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
      if (!response.ok) {
        let msg = `Cancel failed (HTTP ${response.status})`;
        try { msg = (await response.json()).message || msg; } catch (x) { /* no body */ }
        throw new Error(msg);
      }
      showAlert(`Booking #${id} cancelled.`);
      if ($('bookingId').value === id) resetForm();
      await loadAll();
    } catch (err) {
      showAlert(err.message, 'danger');
    } finally { setLoading(false); }
  }
});

// ---------- reports ----------
function doRouteReport() {
  const source = $('rSource').value.trim();
  const dest = $('rDest').value.trim();
  if (!source || !dest) return showAlert('Enter both From and To cities.', 'warning');
  runReport('route', { source, dest }, `Route: ${source} → ${dest}`, 'No bookings found for this route.');
}

function doDateReport() {
  const travelDate = $('rDate').value;
  if (!travelDate) return showAlert('Select a travel date.', 'warning');
  runReport('date', { travelDate }, `Date: ${travelDate}`, 'No bookings found for this date.');
}

function doPassengerReport() {
  const passengerName = $('rPassenger').value.trim();
  if (!passengerName) return showAlert('Enter a passenger name.', 'warning');
  runReport('passenger', { passengerName }, `Passenger: ${passengerName}`, 'No bookings found for this passenger.');
}

$('routeBtn').addEventListener('click', doRouteReport);
$('dateBtn').addEventListener('click', doDateReport);
$('passengerBtn').addEventListener('click', doPassengerReport);

[['rSource', doRouteReport], ['rDest', doRouteReport],
 ['rDate', doDateReport], ['rPassenger', doPassengerReport]].forEach(([id, fn]) => {
  $(id).addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.defaultPrevented) { e.preventDefault(); fn(); }
  });
});

$('showAllBtn').addEventListener('click', () => {
  ['rSource', 'rDest', 'rDate', 'rPassenger'].forEach((id) => { $(id).value = ''; });
  loadAll();
});

// ---------- init: default to today's date so buses & seats appear immediately ----------
$('travelDate').min = todayStr();
$('travelDate').value = todayStr();
(async function initialize() {
  try {
    await loadBuses();
  } catch (error) {
    showAlert(error.message, 'danger');
  }
  await loadAll();
})();
