const API_BASE = '';
const rows = document.getElementById('ticketRows');
const form = document.getElementById('ticketForm');
const message = document.getElementById('formMessage');

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function statusClass(status) {
  if (status === 'Completed') return 'status-completed';
  if (status === 'In Progress') return 'status-progress';
  return 'status-pending';
}

function renderTickets(tickets) {
  document.getElementById('totalCount').textContent = tickets.length;
  document.getElementById('pendingCount').textContent = tickets.filter(t => t.status === 'Pending').length;
  document.getElementById('progressCount').textContent = tickets.filter(t => t.status === 'In Progress').length;
  document.getElementById('completedCount').textContent = tickets.filter(t => t.status === 'Completed').length;
  document.getElementById('tableCount').textContent = `${tickets.length} record${tickets.length === 1 ? '' : 's'}`;

  if (!tickets.length) {
    rows.innerHTML = '<tr><td colspan="4" class="empty-state">No tickets yet. Submit your first support request.</td></tr>';
    return;
  }

  rows.innerHTML = tickets.map(ticket => `
    <tr>
      <td><span class="ticket-id">#${ticket.id}</span></td>
      <td><div class="requester">${escapeHtml(ticket.requester_name)}</div><div class="issue" title="${escapeHtml(ticket.title)}">${escapeHtml(ticket.title)}</div></td>
      <td><span class="status-pill ${statusClass(ticket.status)}">${escapeHtml(ticket.status)}</span></td>
      <td><select class="status-select" aria-label="Update status for ticket ${ticket.id}" data-ticket-id="${ticket.id}">
        ${['Pending', 'In Progress', 'Completed'].map(status => `<option value="${status}" ${ticket.status === status ? 'selected' : ''}>${status}</option>`).join('')}
      </select></td>
    </tr>`).join('');
}

async function loadTickets() {
  rows.innerHTML = '<tr><td colspan="4" class="empty-state">Loading tickets...</td></tr>';
  try {
    const response = await fetch(`${API_BASE}/tickets`);
    if (!response.ok) throw new Error(`Server returned ${response.status}`);
    const tickets = await response.json();
    renderTickets(tickets);
    document.getElementById('lastUpdated').textContent = `Last refreshed: ${new Date().toLocaleTimeString()}`;
  } catch (error) {
    rows.innerHTML = `<tr><td colspan="4" class="empty-state">Could not load tickets. Check that the application and database are running.</td></tr>`;
    document.getElementById('lastUpdated').textContent = 'Connection unavailable';
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  message.className = 'form-message';
  message.textContent = 'Submitting request...';
  const payload = {
    requester_name: form.requester_name.value.trim(),
    title: form.title.value.trim(),
    description: form.description.value.trim()
  };
  try {
    const response = await fetch(`${API_BASE}/tickets`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.detail || 'Could not submit ticket.');
    form.reset();
    message.textContent = `Ticket #${result.id} submitted successfully.`;
    await loadTickets();
  } catch (error) {
    message.textContent = error.message;
    message.className = 'form-message error';
  } finally {
    submitButton.disabled = false;
  }
});

rows.addEventListener('change', async (event) => {
  const select = event.target.closest('select[data-ticket-id]');
  if (!select) return;
  select.disabled = true;
  try {
    const response = await fetch(`${API_BASE}/tickets/${select.dataset.ticketId}/status`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: select.value })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.detail || 'Could not update status.');
    await loadTickets();
  } catch (error) {
    alert(error.message);
    await loadTickets();
  }
});

document.getElementById('refreshButton').addEventListener('click', loadTickets);
loadTickets();
