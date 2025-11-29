// Check if already logged in
(async () => {
  const { user_email } = await chrome.storage.local.get(['user_email']);
  if (user_email) {
    window.close();
    return;
  }
})();

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  const loginBtn = document.getElementById('loginBtn');
  const errorDiv = document.getElementById('error');
  const successDiv = document.getElementById('success');
  
  errorDiv.style.display = 'none';
  successDiv.style.display = 'none';
  loginBtn.disabled = true;
  loginBtn.textContent = 'Logging in...';
  
  try {
    const response = await fetch('https://vigil-ai.demoday.aurigait.com/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    
    const data = await response.json();
    
    if (data.success) {
      await chrome.storage.local.set({ user_email: email });
      successDiv.textContent = 'Login successful! Redirecting...';
      successDiv.style.display = 'block';
      setTimeout(() => window.close(), 1500);
    } else {
      errorDiv.textContent = '❌ Email not registered. Please contact admin for access.';
      errorDiv.style.display = 'block';
    }
  } catch (error) {
    errorDiv.textContent = '❌ Connection failed. Please check if the server is running.';
    errorDiv.style.display = 'block';
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = 'Login';
  }
});
