// popup.js - Popup interface logic

document.addEventListener('DOMContentLoaded', async () => {
  // Load statistics
  await loadStats();

  // Button handlers
  document.getElementById('openOptions').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  document.getElementById('viewLogs').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
    // Options page will show logs tab
  });
});

// Load and display statistics
async function loadStats() {
  try {
    const { logs = [] } = await chrome.storage.local.get('logs');
    
    const stats = {
      total: logs.length,
      blocked: 0,
      warned: 0,
      masked: 0
    };

    for (const log of logs) {
      if (log.action === 'block' || log.action === 'warn-cancel') {
        stats.blocked++;
      } else if (log.action === 'warn-override') {
        stats.warned++;
      } else if (log.action === 'mask') {
        stats.masked++;
      }
    }

    document.getElementById('totalDetections').textContent = stats.total;
    document.getElementById('blockedCount').textContent = stats.blocked;
  } catch (e) {
    console.error('Failed to load stats:', e);
  }
}
