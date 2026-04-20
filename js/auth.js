// ============================================
// AUTH.JS - Authentication Logic
// Kurnia Buku Polman
// ============================================

// Toast for auth pages (lightweight version)
function showToastAuth(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const iconMap = { success: 'check-circle', error: 'exclamation-circle', info: 'info-circle' };
    toast.innerHTML = `<i class="fas fa-${iconMap[type] || 'info-circle'}" aria-hidden="true"></i> ${message}`;
    toast.setAttribute('role', 'alert');
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

// Make it globally available for inline onclick handlers
window.showToastAuth = showToastAuth;

document.addEventListener('DOMContentLoaded', () => {
    // Check if already logged in
    checkAuthRedirect();

    // Login Form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
        // Real-time validation on input
        setupFieldValidation('loginEmail', validateEmail, 'loginEmailError');
        setupFieldValidation('loginPassword', validateLoginPassword, 'loginPasswordError');
    }

    // Register Form
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
        // Real-time validation
        setupFieldValidation('regName', validateName, 'regNameError');
        setupFieldValidation('regEmail', validateEmail, 'regEmailError');
        setupFieldValidation('regPassword', validateRegPassword, 'regPasswordError');
        setupFieldValidation('regConfirmPassword', validateConfirmPassword, 'regConfirmError');
        setupFieldValidation('regRole', validateRole, 'regRoleError');

        // Password strength meter
        const regPassword = document.getElementById('regPassword');
        if (regPassword) {
            regPassword.addEventListener('input', updatePasswordStrength);
        }
    }

    // ---- Password Toggles ----
    initPasswordToggle('togglePassword', 'loginPassword');
    initPasswordToggle('toggleRegPassword', 'regPassword');
    initPasswordToggle('toggleRegConfirmPassword', 'regConfirmPassword');

    // ---- Forgot Password Modal ----
    const forgotPasswordLink = document.getElementById('forgotPasswordLink');
    const forgotPasswordModal = document.getElementById('forgotPasswordModal');
    const closeForgotModal = document.getElementById('closeForgotModal');
    const forgotPasswordForm = document.getElementById('forgotPasswordForm');

    if (forgotPasswordLink) {
        forgotPasswordLink.addEventListener('click', (e) => {
            e.preventDefault();
            forgotPasswordModal.style.display = 'flex';
            // Focus trap - focus first input
            setTimeout(() => document.getElementById('resetEmail')?.focus(), 100);
        });
    }

    if (closeForgotModal) {
        closeForgotModal.addEventListener('click', () => {
            forgotPasswordModal.style.display = 'none';
            // Return focus to trigger
            forgotPasswordLink?.focus();
        });
    }

    if (forgotPasswordModal) {
        forgotPasswordModal.addEventListener('click', (e) => {
            if (e.target === forgotPasswordModal) {
                forgotPasswordModal.style.display = 'none';
            }
        });

        // Close on Escape
        forgotPasswordModal.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                forgotPasswordModal.style.display = 'none';
                forgotPasswordLink?.focus();
            }
        });
    }

    if (forgotPasswordForm) {
        forgotPasswordForm.addEventListener('submit', handleForgotPassword);
        setupFieldValidation('resetEmail', validateEmail, 'resetEmailError');
    }
});

// ============================================
// PASSWORD TOGGLE
// ============================================
function initPasswordToggle(toggleId, inputId) {
    const toggle = document.getElementById(toggleId);
    if (!toggle) return;

    toggle.addEventListener('click', () => {
        const input = document.getElementById(inputId);
        if (!input) return;
        const icon = toggle.querySelector('i');
        if (input.type === 'password') {
            input.type = 'text';
            icon.classList.replace('fa-eye', 'fa-eye-slash');
            toggle.setAttribute('aria-label', 'Sembunyikan password');
        } else {
            input.type = 'password';
            icon.classList.replace('fa-eye-slash', 'fa-eye');
            toggle.setAttribute('aria-label', 'Tampilkan password');
        }
    });

    // Keyboard support
    toggle.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggle.click();
        }
    });
}

// ============================================
// FIELD VALIDATION HELPERS
// ============================================
function setupFieldValidation(fieldId, validatorFn, errorId) {
    const field = document.getElementById(fieldId);
    if (!field) return;

    field.addEventListener('blur', () => {
        const result = validatorFn(field.value);
        const errorEl = document.getElementById(errorId);
        if (!result.valid) {
            showFieldError(field, errorEl, result.message);
        } else {
            clearFieldError(field, errorEl);
            field.classList.add('input-valid');
        }
    });

    field.addEventListener('input', () => {
        const errorEl = document.getElementById(errorId);
        // Only clear error on input, don't revalidate until blur
        if (field.classList.contains('input-error')) {
            const result = validatorFn(field.value);
            if (result.valid) {
                clearFieldError(field, errorEl);
                field.classList.add('input-valid');
            }
        }
    });
}

function showFieldError(field, errorEl, message) {
    field.classList.add('input-error');
    field.classList.remove('input-valid');
    if (errorEl) {
        errorEl.textContent = message;
        errorEl.style.display = 'block';
    }
}

function clearFieldError(field, errorEl) {
    field.classList.remove('input-error');
    if (errorEl) {
        errorEl.textContent = '';
        errorEl.style.display = 'none';
    }
}

function clearAllFieldErrors() {
    document.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));
    document.querySelectorAll('.input-valid').forEach(el => el.classList.remove('input-valid'));
    document.querySelectorAll('.field-error').forEach(el => {
        el.textContent = '';
        el.style.display = 'none';
    });
}

// ============================================
// VALIDATORS
// ============================================
function validateEmail(value) {
    if (!value || !value.trim()) return { valid: false, message: 'Email wajib diisi.' };
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value.trim())) return { valid: false, message: 'Format email tidak valid.' };
    return { valid: true };
}

function validateLoginPassword(value) {
    if (!value) return { valid: false, message: 'Password wajib diisi.' };
    if (value.length < 6) return { valid: false, message: 'Password minimal 6 karakter.' };
    return { valid: true };
}

function validateName(value) {
    if (!value || !value.trim()) return { valid: false, message: 'Nama lengkap wajib diisi.' };
    if (value.trim().length < 3) return { valid: false, message: 'Nama minimal 3 karakter.' };
    return { valid: true };
}

function validateRegPassword(value) {
    if (!value) return { valid: false, message: 'Password wajib diisi.' };
    if (value.length < 8) return { valid: false, message: 'Password minimal 8 karakter.' };
    if (!/[A-Z]/.test(value)) return { valid: false, message: 'Password harus mengandung huruf kapital.' };
    if (!/[0-9]/.test(value)) return { valid: false, message: 'Password harus mengandung angka.' };
    return { valid: true };
}

function validateConfirmPassword(value) {
    const password = document.getElementById('regPassword')?.value || '';
    if (!value) return { valid: false, message: 'Konfirmasi password wajib diisi.' };
    if (value !== password) return { valid: false, message: 'Password dan konfirmasi tidak cocok.' };
    return { valid: true };
}

function validateRole(value) {
    if (!value) return { valid: false, message: 'Silakan pilih jabatan.' };
    return { valid: true };
}

// ============================================
// PASSWORD STRENGTH METER
// ============================================
function updatePasswordStrength() {
    const password = document.getElementById('regPassword')?.value || '';
    const fill = document.getElementById('strengthFill');
    const text = document.getElementById('strengthText');
    if (!fill || !text) return;

    let strength = 0;
    if (password.length >= 8) strength++;
    if (password.length >= 12) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;

    const levels = [
        { label: '', color: 'transparent', width: '0%' },
        { label: 'Sangat Lemah', color: '#ef4444', width: '20%' },
        { label: 'Lemah', color: '#f59e0b', width: '40%' },
        { label: 'Cukup', color: '#f59e0b', width: '60%' },
        { label: 'Kuat', color: '#10b981', width: '80%' },
        { label: 'Sangat Kuat', color: '#059669', width: '100%' }
    ];

    const level = levels[Math.min(strength, 5)];
    fill.style.width = level.width;
    fill.style.background = level.color;
    text.textContent = password.length > 0 ? level.label : '';
    text.style.color = level.color;
}

// ============================================
// LOADING STATE HELPERS
// ============================================
function setButtonLoading(btn, loading) {
    if (!btn) return;
    const textEl = btn.querySelector('.btn-text');
    const loadingEl = btn.querySelector('.btn-loading');
    const iconEl = btn.querySelector('.btn-icon-right');

    if (loading) {
        btn.disabled = true;
        btn.classList.add('btn-loading-state');
        if (textEl) textEl.style.display = 'none';
        if (loadingEl) loadingEl.style.display = 'inline-flex';
        if (iconEl) iconEl.style.display = 'none';
    } else {
        btn.disabled = false;
        btn.classList.remove('btn-loading-state');
        if (textEl) textEl.style.display = 'inline';
        if (loadingEl) loadingEl.style.display = 'none';
        if (iconEl) iconEl.style.display = 'inline';
    }
}

// ============================================
// AUTH CHECK
// ============================================
async function checkAuthRedirect() {
    try {
        if (!window.supabaseClient) {
            console.warn('Supabase client belum siap');
            return;
        }
        const { data: { session } } = await supabaseClient.auth.getSession();
        if (session && !window.location.pathname.includes('app.html')) {
            window.location.href = 'app.html';
        }
    } catch (err) {
        console.log('Auth check:', err.message);
    }
}

// ============================================
// HANDLE LOGIN
// ============================================
async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const errorDiv = document.getElementById('loginError');
    const successDiv = document.getElementById('loginSuccess');
    const btn = document.getElementById('loginBtn');

    // Client-side validation
    let hasError = false;
    const emailResult = validateEmail(email);
    if (!emailResult.valid) {
        showFieldError(document.getElementById('loginEmail'), document.getElementById('loginEmailError'), emailResult.message);
        hasError = true;
    }
    const passResult = validateLoginPassword(password);
    if (!passResult.valid) {
        showFieldError(document.getElementById('loginPassword'), document.getElementById('loginPasswordError'), passResult.message);
        hasError = true;
    }
    if (hasError) return;

    errorDiv.style.display = 'none';
    successDiv.style.display = 'none';
    setButtonLoading(btn, true);

    try {
        if (!window.supabaseClient) {
            throw new Error('Koneksi ke server gagal. Periksa koneksi internet Anda.');
        }

        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) throw error;

        successDiv.textContent = 'Login berhasil! Mengalihkan ke dashboard...';
        successDiv.style.display = 'block';

        // Remember me
        if (document.getElementById('rememberMe').checked) {
            localStorage.setItem('kb_remember_email', email);
        } else {
            localStorage.removeItem('kb_remember_email');
        }

        setTimeout(() => {
            window.location.href = 'app.html';
        }, 800);

    } catch (error) {
        const friendlyMessages = {
            'Invalid login credentials': 'Email atau password salah. Silakan coba lagi.',
            'Email not confirmed': 'Email belum diverifikasi. Silakan cek inbox email Anda.',
            'Too many requests': 'Terlalu banyak percobaan login. Coba lagi nanti.',
            'Network request failed': 'Koneksi jaringan bermasalah. Periksa koneksi internet Anda.',
            'Failed to fetch': 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.'
        };

        const message = friendlyMessages[error.message] || `Terjadi kesalahan: ${error.message}`;
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
        setButtonLoading(btn, false);

        // Shake animation for error
        errorDiv.classList.add('shake');
        setTimeout(() => errorDiv.classList.remove('shake'), 500);
    }
}

// ============================================
// HANDLE REGISTER
// ============================================
async function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;
    const role = document.getElementById('regRole').value;
    const errorDiv = document.getElementById('registerError');
    const successDiv = document.getElementById('registerSuccess');
    const btn = document.getElementById('registerBtn');

    errorDiv.style.display = 'none';
    successDiv.style.display = 'none';

    // Comprehensive validation
    let hasError = false;
    const validations = [
        { field: 'regName', validator: validateName, errorId: 'regNameError', value: name },
        { field: 'regEmail', validator: validateEmail, errorId: 'regEmailError', value: email },
        { field: 'regPassword', validator: validateRegPassword, errorId: 'regPasswordError', value: password },
        { field: 'regConfirmPassword', validator: validateConfirmPassword, errorId: 'regConfirmError', value: confirmPassword },
        { field: 'regRole', validator: validateRole, errorId: 'regRoleError', value: role },
    ];

    validations.forEach(({ field, validator, errorId, value }) => {
        const result = validator(value);
        if (!result.valid) {
            showFieldError(document.getElementById(field), document.getElementById(errorId), result.message);
            hasError = true;
        }
    });

    if (hasError) {
        errorDiv.textContent = 'Silakan perbaiki kesalahan pada form di atas.';
        errorDiv.style.display = 'block';
        errorDiv.classList.add('shake');
        setTimeout(() => errorDiv.classList.remove('shake'), 500);
        return;
    }

    setButtonLoading(btn, true);

    try {
        if (!window.supabaseClient) {
            throw new Error('Koneksi ke server gagal. Periksa koneksi internet Anda.');
        }

        const { data, error } = await supabaseClient.auth.signUp({
            email: email,
            password: password,
            options: {
                data: {
                    full_name: name,
                    role: role
                }
            }
        });

        if (error) throw error;

        successDiv.textContent = 'Akun berhasil dibuat! Silakan cek email untuk verifikasi, atau langsung login.';
        successDiv.style.display = 'block';

        setTimeout(() => {
            window.location.href = 'index.html';
        }, 2000);

    } catch (error) {
        const friendlyMessages = {
            'User already registered': 'Email sudah terdaftar. Silakan gunakan email lain atau login.',
            'Signup requires a valid password': 'Password tidak memenuhi persyaratan.',
            'Failed to fetch': 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.',
            'Network request failed': 'Koneksi jaringan bermasalah. Periksa koneksi internet Anda.'
        };

        const message = friendlyMessages[error.message] || `Terjadi kesalahan: ${error.message}`;
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
        setButtonLoading(btn, false);

        errorDiv.classList.add('shake');
        setTimeout(() => errorDiv.classList.remove('shake'), 500);
    }
}

// ============================================
// HANDLE FORGOT PASSWORD
// ============================================
async function handleForgotPassword(e) {
    e.preventDefault();
    const email = document.getElementById('resetEmail').value.trim();
    const messageDiv = document.getElementById('resetMessage');
    const errorDiv = document.getElementById('resetError');
    const btn = document.getElementById('resetSubmitBtn');

    // Validate
    const emailResult = validateEmail(email);
    if (!emailResult.valid) {
        showFieldError(document.getElementById('resetEmail'), document.getElementById('resetEmailError'), emailResult.message);
        return;
    }

    messageDiv.style.display = 'none';
    errorDiv.style.display = 'none';
    setButtonLoading(btn, true);

    try {
        if (!window.supabaseClient) {
            throw new Error('Koneksi ke server gagal. Periksa koneksi internet Anda.');
        }

        const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin + '/index.html'
        });

        if (error) throw error;

        messageDiv.textContent = 'Link reset password telah dikirim ke email Anda. Silakan cek inbox.';
        messageDiv.style.display = 'block';

    } catch (error) {
        const friendlyMessages = {
            'Failed to fetch': 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.'
        };
        errorDiv.textContent = friendlyMessages[error.message] || `Gagal mengirim: ${error.message}`;
        errorDiv.style.display = 'block';
    } finally {
        setButtonLoading(btn, false);
    }
}

// ============================================
// REMEMBER EMAIL
// ============================================
window.addEventListener('load', () => {
    const savedEmail = localStorage.getItem('kb_remember_email');
    const emailInput = document.getElementById('loginEmail');
    const rememberBox = document.getElementById('rememberMe');
    if (savedEmail && emailInput) {
        emailInput.value = savedEmail;
        if (rememberBox) rememberBox.checked = true;
    }
});
