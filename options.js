// options.js - Options page logic

// Default regex patterns
const DEFAULT_PATTERNS = [
  {
    id: 'email',
    label: 'Email Address',
    pattern: '\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}\\b',
    flags: 'gi',
    action: 'warn'
  },
  {
    id: 'ssn',
    label: 'Social Security Number',
    pattern: '\\b\\d{3}-\\d{2}-\\d{4}\\b',
    flags: 'g',
    action: 'block'
  },
  {
    id: 'credit_card',
    label: 'Credit Card',
    pattern: '\\b\\d{4}[\\s-]?\\d{4}[\\s-]?\\d{4}[\\s-]?\\d{4}\\b',
    flags: 'g',
    action: 'block'
  },
  {
    id: 'ipv4',
    label: 'IPv4 Address',
    pattern: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b',
    flags: 'g',
    action: 'warn'
  },
  {
    id: 'jwt',
    label: 'JWT/API Key',
    pattern: '\\beyJ[A-Za-z0-9_-]{10,}\\.[A-Za-z0-9_-]{10,}\\.[A-Za-z0-9_-]{10,}\\b',
    flags: 'g',
    action: 'warn'
  },
  {
    id: 'phone',
    label: 'Phone Number',
    pattern: '\\b(?:\\+?1[-.]?)?\\(?\\d{3}\\)?[-.]?\\d{3}[-.]?\\d{4}\\b',
    flags: 'g',
    action: 'warn'
  }
];

let currentPatterns = [];

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  try {
    await checkAuthentication();
    setupTabs();
    await loadPolicies();
    await loadAISettings();
    setupEventListeners();
  } catch (e) {
    // Not authenticated - login screen already shown
  }
});

// Check authentication
async function checkAuthentication() {
  const { user_email } = await chrome.storage.local.get(['user_email']);
  if (!user_email) {
    document.body.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:center;min-height:100vh;background:#f5f5f5;">
        <div style="background:white;padding:48px;border-radius:12px;box-shadow:0 4px 12px rgba(0,0,0,0.1);text-align:center;max-width:400px;">
          <h1 style="color:#1976d2;margin-bottom:16px;">🛡️ VigilAI</h1>
          <p style="color:#666;margin-bottom:24px;">You are not logged in. Please login to use the extension.</p>
          <button id="login-btn" style="padding:12px 32px;background:#1976d2;color:white;border:none;border-radius:6px;font-size:16px;font-weight:500;cursor:pointer;">Login</button>
        </div>
      </div>
    `;
    document.getElementById('login-btn').addEventListener('click', () => {
      chrome.tabs.create({ url: 'login.html' });
    });
    return;
  }
}

// Setup tab switching
function setupTabs() {
  const tabs = document.querySelectorAll('.tab');
  const contents = document.querySelectorAll('.tab-content');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const tabName = tab.dataset.tab;

      tabs.forEach(t => t.classList.remove('active'));
      contents.forEach(c => c.classList.remove('active'));

      tab.classList.add('active');
      document.getElementById(`${tabName}-tab`).classList.add('active');
    });
  });
}

// Setup event listeners
function setupEventListeners() {
  document.getElementById('logout-btn').addEventListener('click', logout);
  document.getElementById('refresh-policies').addEventListener('click', refreshPolicies);
  document.getElementById('save-ai').addEventListener('click', saveAISettings);
}

// Load regex patterns
async function loadRegexPatterns() {
  const stored = await chrome.storage.local.get('regexPatterns');
  currentPatterns = stored.regexPatterns || DEFAULT_PATTERNS;
  renderRegexTable();
}

// Render regex table
function renderRegexTable() {
  const tbody = document.getElementById('regex-tbody');
  tbody.innerHTML = '';

  currentPatterns.forEach((pattern, index) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td><input type="text" value="${pattern.label}" data-index="${index}" data-field="label" class="pattern-input" style="width: 100%; padding: 6px; border: 1px solid #ddd; border-radius: 4px;"></td>
      <td><input type="text" value="${pattern.pattern}" data-index="${index}" data-field="pattern" class="pattern-input" style="width: 100%; padding: 6px; border: 1px solid #ddd; border-radius: 4px; font-family: monospace; font-size: 12px;"></td>
      <td>
        <select data-index="${index}" data-field="action" class="pattern-select">
          <option value="block" ${pattern.action === 'block' ? 'selected' : ''}>Block</option>
          <option value="warn" ${pattern.action === 'warn' ? 'selected' : ''}>Warn</option>
          <option value="mask" ${pattern.action === 'mask' ? 'selected' : ''}>Mask</option>
          <option value="allow" ${pattern.action === 'allow' ? 'selected' : ''}>Allow</option>
        </select>
      </td>
      <td>
        <button class="btn-danger btn-small" onclick="deleteRegexRow(${index})">Delete</button>
      </td>
    `;
    tbody.appendChild(row);
  });

  // Add change listeners
  document.querySelectorAll('.pattern-input, .pattern-select').forEach(el => {
    el.addEventListener('change', (e) => {
      const index = parseInt(e.target.dataset.index);
      const field = e.target.dataset.field;
      currentPatterns[index][field] = e.target.value;
    });
  });
}

// Add new regex row
function addRegexRow() {
  currentPatterns.push({
    id: 'custom_' + Date.now(),
    label: 'New Pattern',
    pattern: '',
    flags: 'g',
    action: 'warn'
  });
  renderRegexTable();
}

// Delete regex row
window.deleteRegexRow = function(index) {
  if (confirm('Are you sure you want to delete this pattern?')) {
    currentPatterns.splice(index, 1);
    renderRegexTable();
  }
};

// Save regex patterns
async function saveRegexPatterns() {
  try {
    await chrome.storage.local.set({ regexPatterns: currentPatterns });
    showSuccess('regex-success');
  } catch (e) {
    alert('Failed to save patterns: ' + e.message);
  }
}

// Load AI settings
async function loadAISettings() {
  const config = await chrome.storage.local.get(['nerEnabled', 'nerEntityActions']);
  
  document.getElementById('ner-enabled').checked = config.nerEnabled !== false;
  
  if (config.nerEntityActions) {
    const actions = config.nerEntityActions;
    if (actions['B-PER']) document.getElementById('action-per').value = actions['B-PER'];
    if (actions['B-LOC']) document.getElementById('action-loc').value = actions['B-LOC'];
    if (actions['B-ORG']) document.getElementById('action-org').value = actions['B-ORG'];
  }
}

// Save AI settings
async function saveAISettings() {
  try {
    const nerEnabled = document.getElementById('ner-enabled').checked;
    const nerEntityActions = {
      'B-PER': document.getElementById('action-per').value,
      'I-PER': document.getElementById('action-per').value,
      'B-LOC': document.getElementById('action-loc').value,
      'I-LOC': document.getElementById('action-loc').value,
      'B-ORG': document.getElementById('action-org').value,
      'I-ORG': document.getElementById('action-org').value,
      'B-MISC': 'allow',
      'I-MISC': 'allow'
    };

    await chrome.storage.local.set({ nerEnabled, nerEntityActions });
    showSuccess('ai-success');
  } catch (e) {
    alert('Failed to save AI settings: ' + e.message);
  }
}

// Load logs
async function loadLogs() {
  const { logs = [] } = await chrome.storage.local.get('logs');
  const container = document.getElementById('logs-container');
  
  console.log('Loading logs:', logs.length, 'entries');
  console.log('Logs data:', logs);

  if (logs.length === 0) {
    container.innerHTML = '<div class="empty-state">No activity logs yet. Try pasting some text with PII to see detections here.</div>';
    return;
  }

  container.innerHTML = `<p style="margin-bottom: 16px; color: #666;">Showing ${Math.min(logs.length, 50)} of ${logs.length} total logs</p>`;
  
  logs.slice(0, 50).forEach((log, index) => {
    console.log(`Log ${index}:`, log);
    const entry = document.createElement('div');
    entry.className = 'log-entry';

    const actionBadge = getActionBadge(log.action);
    const date = new Date(log.timestamp).toLocaleString();
    
    // Group detections by source
    const detections = log.detections || [];
    const regexDetections = detections.filter(d => d.source === 'regex');
    const aiDetections = detections.filter(d => d.source === 'ai');
    
    console.log(`  Regex: ${regexDetections.length}, AI: ${aiDetections.length}`);
    
    let detectionsHTML = '';
    if (regexDetections.length > 0) {
      detectionsHTML += `<br><strong>Regex:</strong> ${regexDetections.map(d => d.label).join(', ')}`;
    }
    if (aiDetections.length > 0) {
      detectionsHTML += `<br><strong>AI NER:</strong> ${aiDetections.map(d => d.label).join(', ')}`;
    }

    entry.innerHTML = `
      <div class="log-header">
        <span>${date}</span>
        <span>${log.url ? log.url.substring(0, 50) + '...' : 'Unknown URL'}</span>
      </div>
      <div class="log-details">
        ${actionBadge}
        <strong>User Action:</strong> ${log.userAction || 'pending'}
        <br><strong>Total Detections:</strong> ${detections.length}
        ${detectionsHTML}
      </div>
    `;

    container.appendChild(entry);
  });
}

// Get action badge HTML
function getActionBadge(action) {
  if (action === 'block' || action === 'warn-cancel') {
    return '<span class="badge badge-block">BLOCKED</span>';
  } else if (action === 'warn-override') {
    return '<span class="badge badge-warn">WARNED</span>';
  } else if (action === 'mask') {
    return '<span class="badge badge-mask">MASKED</span>';
  }
  return '';
}

// Clear logs
async function clearLogs() {
  if (confirm('Are you sure you want to clear all logs?')) {
    await chrome.storage.local.set({ logs: [] });
    await loadLogs();
  }
}

// Export logs
async function exportLogs() {
  const { logs = [] } = await chrome.storage.local.get('logs');
  const json = JSON.stringify(logs, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `vigilai-logs-${Date.now()}.json`;
  a.click();
  
  URL.revokeObjectURL(url);
}

// Load policies
async function loadPolicies() {
  const { policies = {}, last_policy_fetch, user_email } = await chrome.storage.local.get(['policies', 'last_policy_fetch', 'user_email']);
  const tbody = document.getElementById('policies-tbody');
  
  if (Object.keys(policies).length === 0) {
    tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;color:#999;">No policies loaded. Click Refresh Policies.</td></tr>';
    return;
  }
  
  tbody.innerHTML = '';
  
  const policyLabels = {
    api_keys: 'API Keys',
    jwt_token: 'JWT Token',
    passwords: 'Passwords',
    pan_number: 'PAN Number',
    phone_number: 'Phone Number',
    email_address: 'Email Address',
    aadhaar_number: 'Aadhaar Number',
    passport_number: 'Passport Number',
    bank_account_number: 'Bank Account Number',
    credit_debit_card_number: 'Credit/Debit Card Number'
  };
  
  Object.entries(policies).forEach(([key, value]) => {
    const row = document.createElement('tr');
    const statusClass = value === 'stop' ? 'badge-block' : 'badge-warn';
    const statusText = value === 'stop' ? 'BLOCK' : 'WARN';
    
    row.innerHTML = `
      <td>${policyLabels[key] || key}</td>
      <td><code>${value}</code></td>
      <td><span class="badge ${statusClass}">${statusText}</span></td>
    `;
    tbody.appendChild(row);
  });
  
  if (last_policy_fetch) {
    const lastFetch = new Date(last_policy_fetch).toLocaleString();
    tbody.insertAdjacentHTML('afterend', `<p style="margin-top:12px;color:#666;font-size:12px;">Last synced: ${lastFetch} | User: ${user_email || 'Unknown'}</p>`);
  }
}

// Refresh policies
async function refreshPolicies() {
  const btn = document.getElementById('refresh-policies');
  btn.disabled = true;
  btn.textContent = 'Refreshing...';
  
  await chrome.storage.local.remove('last_policy_fetch');
  chrome.runtime.sendMessage({ action: 'checkPolicies' });
  
  setTimeout(async () => {
    await loadPolicies();
    btn.disabled = false;
    btn.textContent = 'Refresh Policies';
  }, 2000);
}

// Logout
function logout() {
  if (confirm('Are you sure you want to logout? Extension will stop working until you login again.')) {
    chrome.runtime.sendMessage({ action: 'logout' });
    window.close();
  }
}

// Show success message
function showSuccess(id) {
  const el = document.getElementById(id);
  el.style.display = 'block';
  setTimeout(() => {
    el.style.display = 'none';
  }, 3000);
}
