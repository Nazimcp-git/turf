// ─── Authentication Page ──────────────────────────────────────────────────────
import { authService } from '../services/authService.js';
import { toast } from '../components/ui/Toast.js';
import { router } from '../router/router.js';
import { DISTRICTS, ROLES } from '../config/constants.js';

export const AuthPage = {
  async render(container) {
    let activeTab = 'login'; // 'login' | 'register' | 'otp'
    let showPassword = false;
    let loading = false;
    let otpSent = false;
    let confirmationResult = null;
    let resendTimer = 60;
    let timerInterval = null;

    const renderAuth = () => {
      container.innerHTML = `
        <div class="min-h-screen bg-navy text-white flex flex-col px-6 py-8 justify-between">
          <!-- Hidden reCAPTCHA for phone auth -->
          <div id="recaptcha-container" class="hidden"></div>

          <!-- Top Brand -->
          <div class="text-center mt-6 space-y-2">
            <h1 class="text-3xl font-extrabold tracking-tight">Turf<span class="text-turf-500">Mate</span></h1>
            <p class="text-xs text-gray-400 font-medium tracking-wide">Kerala's #1 Sports Turf Booking App</p>
          </div>

          <!-- Card / Form Container -->
          <div class="my-auto w-full max-w-sm mx-auto bg-navy-light/40 border border-white/5 p-6 rounded-3xl shadow-xl space-y-6 z-10 backdrop-blur-md">
            <!-- Tabs -->
            <div class="flex bg-navy p-1 rounded-2xl border border-white/5">
              <button class="flex-1 py-2.5 text-xs font-bold rounded-xl transition-all btn-press ${activeTab === 'login' ? 'bg-turf-500 text-navy' : 'text-gray-400 hover:text-white'}" data-tab="login">Login</button>
              <button class="flex-1 py-2.5 text-xs font-bold rounded-xl transition-all btn-press ${activeTab === 'register' ? 'bg-turf-500 text-navy' : 'text-gray-400 hover:text-white'}" data-tab="register">Register</button>
              <button class="flex-1 py-2.5 text-xs font-bold rounded-xl transition-all btn-press ${activeTab === 'otp' ? 'bg-turf-500 text-navy' : 'text-gray-400 hover:text-white'}" data-tab="otp">OTP</button>
            </div>

            <!-- Dynamic Form Content -->
            <div class="space-y-4">
              ${activeTab === 'login' ? renderLoginForm() : ''}
              ${activeTab === 'register' ? renderRegisterForm() : ''}
              ${activeTab === 'otp' ? renderOtpForm() : ''}
            </div>

            <!-- Divider (Only for login/register, Google OAuth) -->
            ${activeTab !== 'otp' || !otpSent ? `
              <div class="relative flex items-center justify-center my-4">
                <div class="absolute inset-0 border-t border-white/5"></div>
                <span class="relative px-3 text-[10px] uppercase font-bold tracking-widest text-gray-500 bg-[#151525]">Or connect with</span>
              </div>

              <!-- Google Sign-In -->
              <button class="w-full py-3.5 bg-white text-navy font-bold rounded-xl flex items-center justify-center gap-2.5 hover:bg-gray-100 transition-colors btn-press text-xs tracking-wider" id="btn-google">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
                </svg>
                Google Account
              </button>
            ` : ''}
          </div>

          <!-- Footer/Privacy -->
          <div class="text-center text-[10px] text-gray-500 font-semibold px-8 mt-6">
            By signing in, you agree to our <a href="#" class="underline hover:text-white">Terms of Service</a> and <a href="#" class="underline hover:text-white">Privacy Policy</a>
          </div>
        </div>
      `;

      // Reinitialize Lucide Icons
      if (window.lucide) window.lucide.createIcons();

      // Bind events
      bindEvents();
    };

    const renderLoginForm = () => `
      <form class="space-y-4" id="login-form">
        <div class="space-y-1.5">
          <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Email Address</label>
          <div class="relative">
            <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center"><i data-lucide="mail" class="w-4 h-4 text-gray-500"></i></span>
            <input type="email" id="email" required placeholder="name@example.com" class="w-full pl-10 pr-4 py-3 bg-navy border border-white/5 rounded-xl text-sm focus:border-turf-500 transition-colors text-white placeholder-gray-600"/>
          </div>
        </div>
        <div class="space-y-1.5">
          <div class="flex justify-between items-center">
            <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Password</label>
            <button type="button" class="text-[10px] font-bold text-turf-500 hover:underline" id="btn-forgot">Forgot Password?</button>
          </div>
          <div class="relative">
            <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center"><i data-lucide="lock" class="w-4 h-4 text-gray-500"></i></span>
            <input type="${showPassword ? 'text' : 'password'}" id="password" required placeholder="••••••••" class="w-full pl-10 pr-10 py-3 bg-navy border border-white/5 rounded-xl text-sm focus:border-turf-500 transition-colors text-white placeholder-gray-600"/>
            <button type="button" class="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-500 hover:text-white" id="toggle-password">
              <i data-lucide="${showPassword ? 'eye-off' : 'eye'}" class="w-4 h-4"></i>
            </button>
          </div>
        </div>
        <button type="submit" class="w-full py-3.5 bg-turf-500 text-navy font-bold rounded-xl shadow-lg shadow-turf-500/10 btn-press text-xs tracking-wider flex items-center justify-center gap-2" ${loading ? 'disabled' : ''}>
          ${loading ? '<span class="w-4 h-4 border-2 border-navy border-t-transparent rounded-full animate-spin"></span> Loading...' : 'Login Account'}
        </button>
      </form>
    `;

    const renderRegisterForm = () => `
      <form class="space-y-4" id="register-form">
        <div class="space-y-1.5">
          <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Full Name</label>
          <div class="relative">
            <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center"><i data-lucide="user" class="w-4 h-4 text-gray-500"></i></span>
            <input type="text" id="reg-name" required placeholder="Sachin Tendulkar" class="w-full pl-10 pr-4 py-3 bg-navy border border-white/5 rounded-xl text-sm focus:border-turf-500 transition-colors text-white placeholder-gray-600"/>
          </div>
        </div>
        <div class="space-y-1.5">
          <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Email Address</label>
          <div class="relative">
            <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center"><i data-lucide="mail" class="w-4 h-4 text-gray-500"></i></span>
            <input type="email" id="reg-email" required placeholder="sachin@example.com" class="w-full pl-10 pr-4 py-3 bg-navy border border-white/5 rounded-xl text-sm focus:border-turf-500 transition-colors text-white placeholder-gray-600"/>
          </div>
        </div>
        <div class="space-y-1.5">
          <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Phone Number</label>
          <div class="relative">
            <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center"><i data-lucide="phone" class="w-4 h-4 text-gray-500"></i></span>
            <input type="tel" id="reg-phone" required placeholder="+91 9876543210" class="w-full pl-10 pr-4 py-3 bg-navy border border-white/5 rounded-xl text-sm focus:border-turf-500 transition-colors text-white placeholder-gray-600"/>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div class="space-y-1.5">
            <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">District</label>
            <select id="reg-district" class="w-full px-3.5 py-3 bg-navy border border-white/5 rounded-xl text-sm focus:border-turf-500 transition-colors text-white">
              ${DISTRICTS.map(d => `<option value="${d}" ${d === 'Ernakulam' ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>
          <div class="space-y-1.5">
            <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Register As</label>
            <select id="reg-role" class="w-full px-3.5 py-3 bg-navy border border-white/5 rounded-xl text-sm focus:border-turf-500 transition-colors text-white">
              <option value="customer" selected>Customer</option>
              <option value="owner">Turf Owner</option>
              <option value="admin">Platform Admin</option>
            </select>
          </div>
        </div>
        <div class="space-y-1.5">
          <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Create Password</label>
          <div class="relative">
            <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center"><i data-lucide="lock" class="w-4 h-4 text-gray-500"></i></span>
            <input type="${showPassword ? 'text' : 'password'}" id="reg-password" required placeholder="••••••••" class="w-full pl-10 pr-10 py-3 bg-navy border border-white/5 rounded-xl text-sm focus:border-turf-500 transition-colors text-white placeholder-gray-600"/>
            <button type="button" class="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-500 hover:text-white" id="toggle-password">
              <i data-lucide="${showPassword ? 'eye-off' : 'eye'}" class="w-4 h-4"></i>
            </button>
          </div>
        </div>
        <button type="submit" class="w-full py-3.5 bg-turf-500 text-navy font-bold rounded-xl shadow-lg shadow-turf-500/10 btn-press text-xs tracking-wider flex items-center justify-center gap-2" ${loading ? 'disabled' : ''}>
          ${loading ? '<span class="w-4 h-4 border-2 border-navy border-t-transparent rounded-full animate-spin"></span> Registering...' : 'Register Profile'}
        </button>
      </form>
    `;

    const renderOtpForm = () => `
      <div class="space-y-4">
        ${!otpSent ? `
          <!-- Phase 1: Request OTP -->
          <form class="space-y-4" id="otp-request-form">
            <div class="space-y-1.5">
              <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Mobile Number</label>
              <div class="relative">
                <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center text-xs font-bold text-gray-500">+91</span>
                <input type="tel" id="otp-phone" required placeholder="9876543210" class="w-full pl-12 pr-4 py-3 bg-navy border border-white/5 rounded-xl text-sm focus:border-turf-500 transition-colors text-white placeholder-gray-600"/>
              </div>
            </div>
            <button type="submit" class="w-full py-3.5 bg-turf-500 text-navy font-bold rounded-xl shadow-lg shadow-turf-500/10 btn-press text-xs tracking-wider flex items-center justify-center gap-2" ${loading ? 'disabled' : ''}>
              ${loading ? '<span class="w-4 h-4 border-2 border-navy border-t-transparent rounded-full animate-spin"></span> Sending...' : 'Send Verification OTP'}
            </button>
          </form>
        ` : `
          <!-- Phase 2: Enter OTP -->
          <form class="space-y-4" id="otp-verify-form">
            <div class="text-center space-y-1.5">
              <p class="text-xs text-gray-400">An OTP has been sent to your number</p>
            </div>
            <div class="space-y-1.5">
              <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">6-Digit Verification Code</label>
              <input type="text" id="otp-code" maxlength="6" required placeholder="000000" class="w-full py-3.5 text-center bg-navy border border-white/5 rounded-xl text-lg font-bold tracking-widest focus:border-turf-500 transition-colors text-white placeholder-gray-600"/>
            </div>
            <button type="submit" class="w-full py-3.5 bg-turf-500 text-navy font-bold rounded-xl shadow-lg shadow-turf-500/10 btn-press text-xs tracking-wider flex items-center justify-center gap-2" ${loading ? 'disabled' : ''}>
              ${loading ? '<span class="w-4 h-4 border-2 border-navy border-t-transparent rounded-full animate-spin"></span> Verifying...' : 'Verify OTP'}
            </button>
            <div class="text-center pt-2">
              ${resendTimer > 0 ? `
                <span class="text-[10px] text-gray-500 font-semibold">Resend OTP in <span class="text-white">${resendTimer}s</span></span>
              ` : `
                <button type="button" class="text-[10px] font-bold text-turf-500 hover:underline" id="btn-resend">Resend Verification Code</button>
              `}
            </div>
          </form>
        `}
      </div>
    `;

    const bindEvents = () => {
      // Tab switcher
      container.querySelectorAll('[data-tab]').forEach(btn => {
        btn.onclick = () => {
          activeTab = btn.getAttribute('data-tab');
          otpSent = false;
          clearInterval(timerInterval);
          renderAuth();
        };
      });

      // Google OAuth
      const gBtn = document.getElementById('btn-google');
      if (gBtn) {
        gBtn.onclick = async () => {
          try {
            await authService.loginGoogle();
            toast.success('Successfully logged in with Google!');
            router.navigate('/home', { replace: true });
          } catch (err) {
            toast.error(err.message || 'Google Auth failed');
          }
        };
      }

      // Password visibility toggles
      const passTog = document.getElementById('toggle-password');
      if (passTog) {
        passTog.onclick = () => {
          showPassword = !showPassword;
          renderAuth();
        };
      }

      // Forgot password trigger
      const forgBtn = document.getElementById('btn-forgot');
      if (forgBtn) {
        forgBtn.onclick = async () => {
          const emailInput = document.getElementById('email')?.value;
          if (!emailInput) {
            toast.warning('Please enter your email address to reset password.');
            return;
          }
          try {
            await authService.resetPassword(emailInput);
            toast.success(`Password reset email sent to ${emailInput}`);
          } catch (err) {
            toast.error(err.message || 'Reset failed');
          }
        };
      }

      // Email Login Form
      const logForm = document.getElementById('login-form');
      if (logForm) {
        logForm.onsubmit = async (e) => {
          e.preventDefault();
          const email = document.getElementById('email').value;
          const password = document.getElementById('password').value;
          
          loading = true;
          renderAuth();
          
          try {
            await authService.loginEmail(email, password);
            toast.success('Welcome back!');
            router.navigate('/home', { replace: true });
          } catch (err) {
            toast.error(err.message || 'Login failed');
            loading = false;
            renderAuth();
          }
        };
      }

      // Email Register Form
      const regForm = document.getElementById('register-form');
      if (regForm) {
        regForm.onsubmit = async (e) => {
          e.preventDefault();
          const name = document.getElementById('reg-name').value;
          const email = document.getElementById('reg-email').value;
          const phone = document.getElementById('reg-phone').value;
          const district = document.getElementById('reg-district').value;
          const role = document.getElementById('reg-role').value;
          const password = document.getElementById('reg-password').value;

          loading = true;
          renderAuth();

          try {
            await authService.register({ email, password, name, phone, role, district });
            toast.success('Registration successful! Welcome to TurfMate.');
            router.navigate('/home', { replace: true });
          } catch (err) {
            toast.error(err.message || 'Registration failed');
            loading = false;
            renderAuth();
          }
        };
      }

      // Phone OTP Forms
      const requestOtpForm = document.getElementById('otp-request-form');
      if (requestOtpForm) {
        requestOtpForm.onsubmit = async (e) => {
          e.preventDefault();
          const phone = '+91' + document.getElementById('otp-phone').value;
          
          loading = true;
          renderAuth();

          try {
            // Setup hidden reCAPTCHA invisible verifier
            if (!window.recaptchaVerifier) {
              window.recaptchaVerifier = new firebase.auth.RecaptchaVerifier('recaptcha-container', {
                size: 'invisible'
              });
            }
            
            confirmationResult = await authService.loginPhone(phone, window.recaptchaVerifier);
            toast.success('OTP sent successfully!');
            otpSent = true;
            loading = false;
            resendTimer = 60;
            startResendTimer();
            renderAuth();
          } catch (err) {
            toast.error(err.message || 'Failed to send OTP. Try Google or Email login.');
            loading = false;
            renderAuth();
          }
        };
      }

      const verifyOtpForm = document.getElementById('otp-verify-form');
      if (verifyOtpForm) {
        verifyOtpForm.onsubmit = async (e) => {
          e.preventDefault();
          const code = document.getElementById('otp-code').value;

          loading = true;
          renderAuth();

          try {
            await authService.verifyOTP(confirmationResult, code);
            toast.success('Phone verified successfully!');
            clearInterval(timerInterval);
            router.navigate('/home', { replace: true });
          } catch (err) {
            toast.error(err.message || 'Incorrect OTP code');
            loading = false;
            renderAuth();
          }
        };
      }

      const resendBtn = document.getElementById('btn-resend');
      if (resendBtn) {
        resendBtn.onclick = () => {
          otpSent = false;
          renderAuth();
        };
      }
    };

    const startResendTimer = () => {
      clearInterval(timerInterval);
      timerInterval = setInterval(() => {
        resendTimer--;
        if (resendTimer <= 0) {
          clearInterval(timerInterval);
        }
        // Repaint timer part safely
        const timerLabel = container.querySelector('#otp-verify-form span');
        if (timerLabel && resendTimer > 0) {
          timerLabel.innerHTML = `Resend OTP in <span class="text-white">${resendTimer}s</span>`;
        } else if (resendTimer === 0) {
          renderAuth();
        }
      }, 1000);
    };

    renderAuth();

    return () => {
      clearInterval(timerInterval);
    };
  }
};

export default AuthPage.render;
