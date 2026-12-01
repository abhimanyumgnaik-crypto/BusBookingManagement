/* Bus Travel Booking Management - Vanilla JS frontend (fetch API) */
const API = '/api/v1/busbookings';

let bookingModal, deleteModal, pendingDeleteId = null;

const $ = (id) => document.getElementById(id);

document.addEventListener('DOMContentLoaded', () => {
    bookingModal = new bootstrap.Modal($('bookingModal'));
    deleteModal = new bootstrap.Modal($('deleteModal'));

    $('btnAdd').addEventListener('click', openAddModal);
    $('bookingForm').addEventListener('submit', saveBooking);
    $('btnConfirmDelete').addEventListener('click', confirmDelete);
    $('btnShowAll').addEventListener('click', resetReports);

    $('routeForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const q = new URLSearchParams({source: $('repSource').value.trim(), dest: $('repDest').value.trim()});
        runReport(`${API}/reports/route?${q}`, `Route: ${$('repSource').value.trim()} \u2192 ${$('repDest').value.trim()}`);
    });
    $('dateForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const q = new URLSearchParams({travelDate: $('repDate').value});
        runReport(`${API}/reports/date?${q}`, `Travel date: ${$('repDate').value}`);
    });
    $('passengerForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const q = new URLSearchParams({passengerName: $('repPassenger').value.trim()});
        runReport(`${API}/reports/passenger?${q}`, `Passenger: ${$('repPassenger').value.trim()}`);
    });

    loadAll();
});

/* ----------------------------------------------------------- helpers */

function esc(value) {
    const div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
}

function todayISO() {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
}

function showAlert(message, type = 'success', targetId = 'alertBox') {
    $(targetId).innerHTML =
        `<div class="alert alert-${type} alert-dismissible fade show" role="alert">${esc(message)}
         <button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`;
    if (type === 'success') {
        setTimeout(() => { if ($(targetId)) $(targetId).innerHTML = ''; }, 4000);
    }
}

/** fetch wrapper: throws Error(message) for non-2xx, safely handles 204 No Content. */
async function api(url, options = {}) {
    let response;
    try {
        response = await fetch(url, {headers: {'Content-Type': 'application/json'}, ...options});
    } catch (networkError) {
        throw new Error('Cannot reach the server. Is the Spring Boot application running?');
    }
    if (!response.ok) {
        let message = `Request failed (HTTP ${response.status})`;
        try {
            const body = await response.json();
            if (body.errors) {
                message = Object.values(body.errors).join(' | ');
            } else if (body.message) {
                message = body.message;
            }
        } catch (ignored) { /* body was not JSON */ }
        throw new Error(message);
    }
    if (response.status === 204) {
        return null;
    }
    return response.json();
}

/* ----------------------------------------------------------- table */

function renderTable(rows, title) {
    $('tableTitle').textContent = title;
    $('countBadge').textContent = `${rows.length} record${rows.length === 1 ? '' : 's'}`;
    const body = $('bookingBody');
    if (rows.length === 0) {
        body.innerHTML = '<tr class="empty-row"><td colspan="9"><i class="bi bi-inbox me-1"></i>No bookings found</td></tr>';
        return;
    }
    body.innerHTML = rows.map((b) => `
        <tr>
            <td>${esc(b.bookingId)}</td>
            <td>${esc(b.passengerName)}</td>
            <td><span class="badge text-bg-dark">${esc(b.busNumber)}</span></td>
            <td>${esc(b.source)}</td>
            <td>${esc(b.destination)}</td>
            <td>${esc(b.travelDate)}</td>
            <td class="text-center">${esc(b.seatNumber)}</td>
            <td class="text-end">${Number(b.ticketFare).toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
            <td class="text-center text-nowrap">
                <button class="btn btn-sm btn-outline-primary" title="Edit" onclick="openEditModal(${b.bookingId})"><i class="bi bi-pencil-square"></i></button>
                <button class="btn btn-sm btn-outline-danger" title="Cancel ticket"
                        onclick="askDelete(${b.bookingId}, '${esc(b.passengerName).replace(/'/g, '&#39;')}')"><i class="bi bi-trash"></i></button>
            </td>
        </tr>`).join('');
}

async function loadAll() {
    try {
        renderTable(await api(API), 'All Bookings');
    } catch (err) {
        showAlert(err.message, 'danger');
    }
}

async function runReport(url, title) {
    try {
        renderTable(await api(url), title);
    } catch (err) {
        showAlert(err.message, 'danger');
    }
}

function resetReports() {
    ['routeForm', 'dateForm', 'passengerForm'].forEach((id) => $(id).reset());
    loadAll();
}

/* ----------------------------------------------------------- create / edit */

function clearFormState() {
    $('bookingForm').classList.remove('was-validated');
    $('formAlert').innerHTML = '';
    $('destination').setCustomValidity('');
}

function openAddModal() {
    clearFormState();
    $('bookingForm').reset();
    $('bookingId').value = '';
    $('modalTitle').textContent = 'New Booking';
    $('travelDate').min = todayISO();
    bookingModal.show();
}

async function openEditModal(id) {
    try {
        const b = await api(`${API}/${id}`);
        clearFormState();
        $('bookingId').value = b.bookingId;
        $('passengerName').value = b.passengerName;
        $('busNumber').value = b.busNumber;
        $('source').value = b.source;
        $('destination').value = b.destination;
        $('travelDate').value = b.travelDate;
        $('travelDate').min = todayISO();
        $('seatNumber').value = b.seatNumber;
        $('ticketFare').value = b.ticketFare;
        $('modalTitle').textContent = `Edit Booking #${b.bookingId}`;
        bookingModal.show();
    } catch (err) {
        showAlert(err.message, 'danger');
    }
}

async function saveBooking(event) {
    event.preventDefault();
    const form = $('bookingForm');

    // client-side rule: source must differ from destination
    const same = $('source').value.trim().toLowerCase() === $('destination').value.trim().toLowerCase()
        && $('destination').value.trim() !== '';
    $('destination').setCustomValidity(same ? 'Source and destination must be different' : '');
    $('destFeedback').textContent = same ? 'Source and destination must be different.' : 'Destination is required.';

    if (!form.checkValidity()) {
        form.classList.add('was-validated');
        return;
    }

    const id = $('bookingId').value;
    const payload = {
        passengerName: $('passengerName').value.trim(),
        busNumber: $('busNumber').value.trim(),
        source: $('source').value.trim(),
        destination: $('destination').value.trim(),
        travelDate: $('travelDate').value,
        seatNumber: Number($('seatNumber').value),
        ticketFare: Number($('ticketFare').value)
    };

    $('btnSave').disabled = true;
    try {
        await api(id ? `${API}/${id}` : API, {method: id ? 'PUT' : 'POST', body: JSON.stringify(payload)});
        bookingModal.hide();
        showAlert(id ? 'Booking updated successfully.' : 'Booking created successfully.');
        loadAll();
    } catch (err) {
        showAlert(err.message, 'danger', 'formAlert');
    } finally {
        $('btnSave').disabled = false;
    }
}

/* ----------------------------------------------------------- delete */

function askDelete(id, name) {
    pendingDeleteId = id;
    $('deleteMessage').textContent = `Cancel the ticket of "${name}" (booking #${id})? This cannot be undone.`;
    deleteModal.show();
}

async function confirmDelete() {
    if (pendingDeleteId == null) return;
    try {
        await api(`${API}/${pendingDeleteId}`, {method: 'DELETE'});
        deleteModal.hide();
        showAlert(`Booking #${pendingDeleteId} cancelled.`);
        pendingDeleteId = null;
        loadAll();
    } catch (err) {
        deleteModal.hide();
        showAlert(err.message, 'danger');
    }
}
