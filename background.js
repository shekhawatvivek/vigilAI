chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    const { user_email } = await chrome.storage.local.get(['user_email']);
    if (!user_email) {
      chrome.tabs.create({ url: 'login.html' });
    }
  }
  checkAndFetchPolicies();
});

chrome.runtime.onStartup.addListener(() => {
  checkAndFetchPolicies();
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'checkPolicies') {
    checkAndFetchPolicies();
  } else if (message.action === 'logout') {
    handleLogout();
  } else if (message.action === 'checkAuth') {
    checkAuth().then(sendResponse);
    return true;
  }
});

async function handleLogout() {
  await chrome.storage.local.clear();
  chrome.tabs.create({ url: 'login.html' });
}

async function checkAuth() {
  const { user_email } = await chrome.storage.local.get(['user_email']);
  return { authenticated: !!user_email };
}

async function checkAndFetchPolicies() {
  try {
    const { user_email, last_policy_fetch } = await chrome.storage.local.get(['user_email', 'last_policy_fetch']);
    if (!user_email) return;
    
    const now = Date.now();
    const fifteenMinutes = 15 * 60 * 1000;
    
    if (!last_policy_fetch || (now - last_policy_fetch) >= fifteenMinutes) {
      const response = await fetch('https://vigil-ai.demoday.aurigait.com/api/user/policies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user_email })
      });
      
      const data = await response.json();
      if (data.policies) {
        await chrome.storage.local.set({ 
          policies: data.policies,
          last_policy_fetch: now
        });
        console.log('Policies updated:', data.policies);
      }
    }
  } catch (e) {
    console.error('Failed to fetch policies:', e);
  }
}
