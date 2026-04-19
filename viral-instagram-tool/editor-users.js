/**
 * ============================================================
 * editor-users.js — Editor Users Management
 * ============================================================
 * Manages editor users stored in localStorage EDITOR_USERS key.
 *
 * Each editor user object:
 * {
 *   id:        string (unique, timestamp-based),
 *   name:      string,
 *   email:     string,
 *   role:      'Admin' | 'Editor',
 *   status:    'active' | 'inactive',
 *   createdAt: number (timestamp)
 * }
 *
 * Roles:
 *   Admin  — full editor access (all sections)
 *   Editor — content-only access (navbar, hero, features, pricing)
 *
 * Depends on: config.js, auth.js, admin-panel.js
 * ============================================================
 */


/* ================================================================
   SECTION 1 — CONSTANTS & STATE
   ================================================================ */

const EDITOR_USERS_KEY = 'EDITOR_USERS';

/* Seed data so the table is never empty on first run */
const EDITOR_USERS_SEED = [
  {
    id: 'eu_seed_1',
    name: 'Admin User',
    email: CONFIG?.ADMIN?.EMAIL || 'admin@tool.com',
    role: 'Admin',
    status: 'active',
    createdAt: Date.now() - 30 * 86400000,
  },
];

let _allEditorUsers = [];  // local working copy
let _searchQuery    = '';  // current filter query


/* ================================================================
   SECTION 2 — INITIALISE
   ================================================================ */
document.addEventListener('DOMContentLoaded', () => {
  /* Require admin authentication — reuse admin-panel.js guard */
  initAdminNav();

  _allEditorUsers = loadEditorUsers();
  renderTable(_allEditorUsers);
  attachPageEvents();
});


/* ================================================================
   SECTION 3 — STORAGE
   ================================================================ */
function loadEditorUsers() {
  try {
    const raw = localStorage.getItem(EDITOR_USERS_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  /* First run — seed with the admin account */
  localStorage.setItem(EDITOR_USERS_KEY, JSON.stringify(EDITOR_USERS_SEED));
  return [...EDITOR_USERS_SEED];
}

function saveEditorUsers(users) {
  localStorage.setItem(EDITOR_USERS_KEY, JSON.stringify(users));
}

function genId() {
  return 'eu_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
}


/* ================================================================
   SECTION 4 — RENDER TABLE
   ================================================================ */
function renderTable(users) {
  const tbody = document.getElementById('euTableBody');
  const count = document.getElementById('euUserCount');
  if (!tbody) return;

  /* Apply search filter */
  const q = _searchQuery.toLowerCase().trim();
  const filtered = q
    ? users.filter(u =>
        u.name.toLowerCase().includes(q)  ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      )
    : users;

  if (count) count.textContent = `${filtered.length} user${filtered.length !== 1 ? 's' : ''}`;

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr>
      <td colspan="6" class="table-empty">
        <span>${_searchQuery ? '🔍' : '👥'}</span>
        ${_searchQuery ? 'No users match your search.' : 'No editor users yet. Click "Add Editor User" to create one.'}
      </td>
    </tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(u => `
    <tr id="eu-row-${escH(u.id)}">
      <td>
        <div class="user-cell">
          <div class="user-cell-avatar">${(u.name || '?').charAt(0).toUpperCase()}</div>
          <div>
            <div class="user-cell-name">${escH(u.name)}</div>
          </div>
        </div>
      </td>
      <td>${escH(u.email)}</td>
      <td>
        <span class="eu-role-pill ${u.role.toLowerCase()}">
          ${u.role === 'Admin' ? '👑' : '✏️'} ${escH(u.role)}
        </span>
      </td>
      <td>
        <span class="status-pill ${u.status === 'active' ? 'active' : 'blocked'}">
          ${u.status === 'active' ? 'Active' : 'Inactive'}
        </span>
      </td>
      <td>${formatDate(u.createdAt)}</td>
      <td>
        <div class="eu-action-group">
          <button class="eu-btn-edit"   onclick="openEditModal('${escAttr(u.id)}')">Edit</button>
          <button class="eu-btn-toggle ${u.status === 'active' ? 'deactivate' : 'activate'}"
                  onclick="toggleUserStatus('${escAttr(u.id)}')">
            ${u.status === 'active' ? 'Deactivate' : 'Activate'}
          </button>
          <button class="eu-btn-delete" onclick="deleteEditorUser('${escAttr(u.id)}')">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function escH(str) {
  return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
function escAttr(str) { return String(str ?? '').replace(/'/g,"\\'"); }


/* ================================================================
   SECTION 5 — CRUD OPERATIONS
   ================================================================ */

/* ── Toggle active/inactive ── */
function toggleUserStatus(id) {
  const user = _allEditorUsers.find(u => u.id === id);
  if (!user) return;
  user.status = user.status === 'active' ? 'inactive' : 'active';
  saveEditorUsers(_allEditorUsers);
  renderTable(_allEditorUsers);
  showAdminToast(
    `User "${user.name}" is now ${user.status}.`,
    'success'
  );
}

/* ── Delete user ── */
function deleteEditorUser(id) {
  const user = _allEditorUsers.find(u => u.id === id);
  if (!user) return;
  if (!confirm(`Delete editor user "${user.name}"? This cannot be undone.`)) return;
  _allEditorUsers = _allEditorUsers.filter(u => u.id !== id);
  saveEditorUsers(_allEditorUsers);
  renderTable(_allEditorUsers);
  showAdminToast(`User "${user.name}" deleted.`, 'success');
}


/* ================================================================
   SECTION 6 — ADD / EDIT MODAL
   ================================================================ */
function openAddModal() {
  document.getElementById('euModalTitle').textContent = 'Add Editor User';
  document.getElementById('euSubmitBtn').textContent  = 'Add User';
  document.getElementById('euUserId').value  = '';
  document.getElementById('euName').value    = '';
  document.getElementById('euEmail').value   = '';
  document.getElementById('euRole').value    = 'Editor';
  document.getElementById('euStatus').value  = 'active';
  document.getElementById('euEmail').removeAttribute('readonly');
  hideFormError();
  showModal();
}

function openEditModal(id) {
  const user = _allEditorUsers.find(u => u.id === id);
  if (!user) return;

  document.getElementById('euModalTitle').textContent = 'Edit Editor User';
  document.getElementById('euSubmitBtn').textContent  = 'Save Changes';
  document.getElementById('euUserId').value  = user.id;
  document.getElementById('euName').value    = user.name;
  document.getElementById('euEmail').value   = user.email;
  document.getElementById('euRole').value    = user.role;
  document.getElementById('euStatus').value  = user.status;
  /* Email is immutable after creation (used as identifier) */
  document.getElementById('euEmail').setAttribute('readonly', 'readonly');
  hideFormError();
  showModal();
}

function handleFormSubmit(e) {
  e.preventDefault();
  const id     = document.getElementById('euUserId').value.trim();
  const name   = document.getElementById('euName').value.trim();
  const email  = document.getElementById('euEmail').value.trim().toLowerCase();
  const role   = document.getElementById('euRole').value;
  const status = document.getElementById('euStatus').value;

  /* Validation */
  if (!name || name.length < 2) {
    return showFormError('Name must be at least 2 characters.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return showFormError('Please enter a valid email address.');
  }

  if (id) {
    /* Edit existing */
    const user = _allEditorUsers.find(u => u.id === id);
    if (!user) return;
    user.name   = name;
    user.role   = role;
    user.status = status;
  } else {
    /* Add new — check for duplicate email */
    if (_allEditorUsers.find(u => u.email === email)) {
      return showFormError('An editor user with this email already exists.');
    }
    _allEditorUsers.push({
      id:        genId(),
      name,
      email,
      role,
      status,
      createdAt: Date.now(),
    });
  }

  saveEditorUsers(_allEditorUsers);
  renderTable(_allEditorUsers);
  hideModal();
  showAdminToast(id ? 'User updated.' : `Editor user "${name}" added.`, 'success');
}

function showModal() {
  document.getElementById('euModal').style.display = 'flex';
  /* Focus the name field */
  setTimeout(() => document.getElementById('euName')?.focus(), 80);
}

function hideModal() {
  document.getElementById('euModal').style.display = 'none';
}

function showFormError(msg) {
  const el = document.getElementById('euFormError');
  if (el) { el.textContent = msg; el.style.display = 'block'; }
}

function hideFormError() {
  const el = document.getElementById('euFormError');
  if (el) { el.textContent = ''; el.style.display = 'none'; }
}


/* ================================================================
   SECTION 7 — ATTACH PAGE EVENTS
   ================================================================ */
function attachPageEvents() {
  /* Open add modal */
  document.getElementById('openAddUserModal')?.addEventListener('click', openAddModal);

  /* Close modal buttons */
  document.getElementById('euModalClose')?.addEventListener('click', hideModal);
  document.getElementById('euCancelBtn')?.addEventListener('click', hideModal);

  /* Click outside modal to close */
  document.getElementById('euModal')?.addEventListener('click', e => {
    if (e.target === document.getElementById('euModal')) hideModal();
  });

  /* Form submit */
  document.getElementById('euUserForm')?.addEventListener('submit', handleFormSubmit);

  /* Search filter */
  document.getElementById('euSearchInput')?.addEventListener('input', e => {
    _searchQuery = e.target.value;
    renderTable(_allEditorUsers);
  });
}
