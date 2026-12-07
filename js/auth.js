// ========================================
// AUTHENTICATION LOGIC
// ========================================

// Check if user is already logged in
document.addEventListener('DOMContentLoaded', () => {
  checkAuthState();
  setupAuthForms();
});

// Check authentication state
function checkAuthState() {
  const currentPage = window.location.pathname.split('/').pop();
  const user = JSON.parse(localStorage.getItem('user'));
  const isGuestMode = localStorage.getItem('guestMode') === 'true';

  // If on login/signup and already logged in, redirect to dashboard
  if ((currentPage === 'login.html' || currentPage === 'login' || currentPage === 'signup.html' || currentPage === 'signup') && (user || isGuestMode)) {
    window.location.replace('dashboard.html');
    return;
  }
}

// Setup authentication forms
function setupAuthForms() {
  const loginForm = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');

  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }

  if (signupForm) {
    signupForm.addEventListener('submit', handleSignup);
    setupPasswordStrength();
  }
}

// Handle Login
async function handleLogin(e) {
  e.preventDefault();

  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const rememberMe = document.getElementById('rememberMe').checked;
  const loginBtn = document.getElementById('loginBtn');

  // Validation
  if (!email || !password) {
    showToast('Please fill in all fields', 'error');
    return;
  }

  // Show loading state
  setButtonLoading(loginBtn, true);

  try {
    // Try Firebase login
    const result = await loginWithEmail(email, password);

    if (result.success) {
      // Save remember me preference
      if (rememberMe) {
        localStorage.setItem('rememberMe', 'true');
      }

      showToast('Login successful! Redirecting...', 'success');

      // Load user data from Firestore
      if (isFirebaseActive()) {
        await loadUserDataFromFirestore();
      }

      // Redirect to dashboard
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 1000);

    } else {
      showToast(result.error || 'Login failed. Please try again.', 'error');
      setButtonLoading(loginBtn, false);
    }

  } catch (error) {
    console.error('Login error:', error);
    showToast('An error occurred. Please try again.', 'error');
    setButtonLoading(loginBtn, false);
  }
}

// Handle Signup
async function handleSignup(e) {
  e.preventDefault();

  const fullName = document.getElementById('fullName').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const confirmPassword = document.getElementById('confirmPassword').value;
  const agreeTerms = document.getElementById('agreeTerms').checked;
  const signupBtn = document.getElementById('signupBtn');

  // Validation
  if (!fullName || !email || !password || !confirmPassword) {
    showToast('Please fill in all fields', 'error');
    return;
  }

  if (password.length < 6) {
    showToast('Password must be at least 6 characters', 'error');
    return;
  }

  if (password !== confirmPassword) {
    showToast('Passwords do not match', 'error');
    return;
  }

  if (!agreeTerms) {
    showToast('Please agree to the terms and conditions', 'error');
    return;
  }

  // Show loading state
  setButtonLoading(signupBtn, true);

  try {
    // Try Firebase signup
    const result = await signUpWithEmail(email, password, fullName);

    if (result.success) {
      showToast('Account created successfully! Redirecting...', 'success');

      // Redirect to dashboard
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 1000);

    } else {
      showToast(result.error || 'Signup failed. Please try again.', 'error');
      setButtonLoading(signupBtn, false);
    }

  } catch (error) {
    console.error('Signup error:', error);
    showToast('An error occurred. Please try again.', 'error');
    setButtonLoading(signupBtn, false);
  }
}

// Login as Guest
function loginAsGuest() {
  const guestUser = {
    uid: 'guest_' + Date.now(),
    email: 'guest@mindbudget.ai',
    displayName: 'Guest User',
    isGuest: true,
    createdAt: new Date().toISOString()
  };

  localStorage.setItem('user', JSON.stringify(guestUser));
  localStorage.setItem('guestMode', 'true');

  showToast('Logged in as guest. Redirecting...', 'success');

  setTimeout(() => {
    window.location.href = 'dashboard.html';
  }, 1000);
}

// Toggle Password Visibility
function togglePasswordVisibility(inputId) {
  const input = document.getElementById(inputId);
  const button = input.nextElementSibling;
  const icon = button.querySelector('i');

  if (input.type === 'password') {
    input.type = 'text';
    icon.classList.remove('fa-eye');
    icon.classList.add('fa-eye-slash');
  } else {
    input.type = 'password';
    icon.classList.remove('fa-eye-slash');
    icon.classList.add('fa-eye');
  }
}

// Setup Password Strength Indicator
function setupPasswordStrength() {
  const passwordInput = document.getElementById('password');
  const strengthIndicator = document.getElementById('passwordStrength');

  if (passwordInput && strengthIndicator) {
    passwordInput.addEventListener('input', () => {
      const password = passwordInput.value;
      const strength = calculatePasswordStrength(password);

      strengthIndicator.className = 'password-strength';

      if (password.length > 0) {
        strengthIndicator.classList.add('active');
        strengthIndicator.classList.add(strength);
      }
    });
  }
}

// Calculate Password Strength
function calculatePasswordStrength(password) {
  let strength = 0;

  if (password.length >= 6) strength++;
  if (password.length >= 10) strength++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
  if (/\d/.test(password)) strength++;
  if (/[^a-zA-Z\d]/.test(password)) strength++;

  if (strength <= 2) return 'weak';
  if (strength <= 4) return 'medium';
  return 'strong';
}

// Set Button Loading State
function setButtonLoading(button, isLoading) {
  if (isLoading) {
    button.classList.add('loading');
    button.disabled = true;
  } else {
    button.classList.remove('loading');
    button.disabled = false;
  }
}

// Show Toast Notification
function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  
  toast.textContent = message;
  toast.className = `toast ${type}`;
  toast.classList.add('active');

  setTimeout(() => {
    toast.classList.remove('active');
  }, 3000);
}

// Handle Forgot Password — shows an inline email input instead of prompt()
function handleForgotPassword() {
  // Reuse the email field if it already has a value
  const emailField = document.getElementById('email');
  const prefilled = emailField ? emailField.value.trim() : '';

  // Build a simple inline modal
  const existing = document.getElementById('forgotModal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'forgotModal';
  modal.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.7);backdrop-filter:blur(6px);';
  modal.innerHTML = `
    <div style="background:rgba(26,26,36,0.97);border:1px solid rgba(139,92,246,0.3);border-radius:16px;padding:2rem;max-width:360px;width:90%;font-family:Poppins,sans-serif;">
      <h3 style="color:#f1f5f9;margin-bottom:0.5rem;">Reset Password</h3>
      <p style="color:#94a3b8;font-size:0.85rem;margin-bottom:1.25rem;">Enter your email and we'll send a reset link.</p>
      <input id="forgotEmailInput" type="email" value="${prefilled}" placeholder="your@email.com"
        style="width:100%;padding:0.8rem 1rem;border-radius:10px;border:2px solid rgba(255,255,255,0.1);background:rgba(0,0,0,0.4);color:#f1f5f9;font-family:inherit;font-size:0.95rem;box-sizing:border-box;margin-bottom:1rem;">
      <div style="display:flex;gap:0.75rem;">
        <button onclick="submitForgotPassword()" style="flex:1;padding:0.75rem;border-radius:10px;border:none;background:linear-gradient(135deg,#8b5cf6,#ec4899);color:#fff;font-weight:700;cursor:pointer;font-family:inherit;">Send Reset Link</button>
        <button onclick="document.getElementById('forgotModal').remove()" style="padding:0.75rem 1rem;border-radius:10px;border:1px solid rgba(255,255,255,0.1);background:none;color:#94a3b8;cursor:pointer;font-family:inherit;">Cancel</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  document.getElementById('forgotEmailInput').focus();
}

async function submitForgotPassword() {
  const email = (document.getElementById('forgotEmailInput')?.value || '').trim();
  if (!email) { showToast('Please enter your email', 'error'); return; }

  const result = await resetPassword(email);
  document.getElementById('forgotModal')?.remove();

  if (result.success) {
    showToast('Password reset email sent! Check your inbox.', 'success');
  } else {
    showToast(result.error || 'Failed to send reset email.', 'error');
  }
}
