/* =========================================================
   My Atelier — Private Passcode / PIN Lock
   Protects your personal notes & photos when hosted online:
   - Automatically enforces Vercel's ATELIER_PIN env var if set
   - Also supports an optional local device PIN (SHA-256 hashed)
   ========================================================= */

(function () {
  const LOCAL_HASH_KEY = 'atelier_local_pin_hash_v1';
  const SESSION_PIN_KEY = 'atelier_session_pin_v1';
  const SESSION_UNLOCKED_KEY = 'atelier_session_unlocked_v1';

  const lockState = {
    serverPinRequired: false,
    locked: false,
    error: ''
  };

  async function hashPin(pin) {
    const clean = `atelier::${String(pin || '').trim()}`;
    if (window.crypto && window.crypto.subtle) {
      const buf = new TextEncoder().encode(clean);
      const dig = await window.crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(dig)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    // Lightweight fallback hash for plain HTTP LAN contexts where subtle may be disabled
    let h = 2166136261;
    for (let i = 0; i < clean.length; i++) {
      h ^= clean.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'f_' + (h >>> 0).toString(16);
  }

  function hasLocalPin() {
    try { return !!localStorage.getItem(LOCAL_HASH_KEY); } catch { return false; }
  }

  function getSessionPin() {
    try { return sessionStorage.getItem(SESSION_PIN_KEY) || ''; } catch { return ''; }
  }

  function isSessionUnlocked() {
    try { return sessionStorage.getItem(SESSION_UNLOCKED_KEY) === '1'; } catch { return false; }
  }

  function getPinHeader() {
    const p = getSessionPin();
    return p ? { 'X-Atelier-Pin': p } : {};
  }

  function ensureLockRoot() {
    let root = document.getElementById('atelier-lock-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'atelier-lock-root';
      document.body.appendChild(root);
    }
    return root;
  }

  function renderLockOverlay() {
    const root = ensureLockRoot();
    if (!lockState.locked) {
      root.innerHTML = '';
      document.body.classList.remove('is-locked');
      return;
    }
    document.body.classList.add('is-locked');
    root.innerHTML = `
      <div class="lock-screen" role="dialog" aria-modal="true" aria-label="Unlock My Atelier">
        <div class="lock-card">
          <div style="font-size:38px;margin-bottom:4px;">🔒</div>
          <h2 style="margin:0 0 4px;font-size:22px;">Private Atelier</h2>
          <p class="text-muted" style="margin:0 0 14px;font-size:13px;">
            Enter your personal passcode to unlock your notes, TTRPG worlds &amp; scrapbook.
          </p>
          <form id="form-unlock-atelier" class="stack" style="gap:10px;">
            <input class="input" id="input-unlock-pin" type="password" inputmode="numeric" autocomplete="current-password" placeholder="Enter passcode..." style="text-align:center;font-size:18px;letter-spacing:4px;" autofocus required />
            ${lockState.error ? `<div class="pill pill-danger" style="justify-content:center;">${lockState.error}</div>` : ''}
            <button class="btn btn-primary" type="submit" style="width:100%;">🔓 Unlock</button>
          </form>
        </div>
      </div>
    `;
    const inp = root.querySelector('#input-unlock-pin');
    setTimeout(() => inp?.focus(), 40);
    root.querySelector('#form-unlock-atelier').addEventListener('submit', async (e) => {
      e.preventDefault();
      const entered = (inp.value || '').trim();
      if (!entered) return;

      if (lockState.serverPinRequired) {
        try {
          const r = await fetch('/api/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pin: entered })
          });
          if (!r.ok) {
            lockState.error = 'Wrong passcode — try again!';
            renderLockOverlay();
            return;
          }
          try {
            sessionStorage.setItem(SESSION_PIN_KEY, entered);
            sessionStorage.setItem(SESSION_UNLOCKED_KEY, '1');
          } catch {}
          lockState.locked = false;
          lockState.error = '';
          renderLockOverlay();
          window.AtelierStore?.syncFromDiskOnBoot?.(true);
          return;
        } catch {
          lockState.error = 'Could not reach unlock endpoint.';
          renderLockOverlay();
          return;
        }
      }

      const stored = localStorage.getItem(LOCAL_HASH_KEY);
      const hashed = await hashPin(entered);
      if (hashed !== stored) {
        lockState.error = 'Wrong passcode — try again!';
        renderLockOverlay();
        return;
      }
      try { sessionStorage.setItem(SESSION_UNLOCKED_KEY, '1'); } catch {}
      lockState.locked = false;
      lockState.error = '';
      renderLockOverlay();
    });
  }

  function lockNow() {
    try {
      sessionStorage.removeItem(SESSION_UNLOCKED_KEY);
      sessionStorage.removeItem(SESSION_PIN_KEY);
    } catch {}
    if (lockState.serverPinRequired || hasLocalPin()) {
      lockState.locked = true;
      lockState.error = '';
      renderLockOverlay();
    } else {
      openSettingsModal();
    }
  }

  function openSettingsModal() {
    let root = document.getElementById('lock-modal-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'lock-modal-root';
      document.body.appendChild(root);
    }
    const localSet = hasLocalPin();
    root.innerHTML = `
      <div class="modal-backdrop" id="lock-set-backdrop" role="dialog" aria-modal="true" aria-label="Passcode Settings">
        <div class="modal-card" style="max-width:430px;">
          <div class="modal-header">
            <h2>🔒 Private Passcode Lock</h2>
            <button class="icon-btn" id="lock-set-close" aria-label="Close">✕</button>
          </div>
          <div class="modal-body">
            <div class="pill ${lockState.serverPinRequired ? 'pill-body' : 'pill-craft'}" style="align-self:flex-start;">
              ${lockState.serverPinRequired ? '☁️ Cloud Server Passcode Active (ATELIER_PIN)' : (localSet ? '🔒 Device Passcode Active' : '🔓 No Passcode Set Yet')}
            </div>
            <p class="text-muted" style="margin:0;font-size:13px;line-height:1.5;">
              ${lockState.serverPinRequired
                ? 'Your cloud deployment is protected by <code>ATELIER_PIN</code> in Vercel Environment Variables. Anyone visiting your link must enter it first.'
                : 'Set a quick passcode for this browser, OR add an <code>ATELIER_PIN</code> Environment Variable in Vercel to lock your cloud link across every device!'}
            </p>
            ${!lockState.serverPinRequired ? `
              <form id="form-set-local-pin" class="stack" style="gap:9px;">
                <input class="input" name="pin" type="password" inputmode="numeric" minlength="4" placeholder="${localSet ? 'Enter new passcode (4+ chars)...' : 'Choose a passcode (4+ chars)...'}" required />
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button class="btn btn-primary btn-sm" type="submit" style="flex:1;">${localSet ? 'Update Passcode' : 'Enable Passcode'}</button>
                  ${localSet ? '<button class="btn btn-ghost btn-sm text-danger" type="button" id="btn-remove-pin">Remove</button>' : ''}
                </div>
              </form>
            ` : ''}
            ${(lockState.serverPinRequired || localSet) ? `
              <button class="btn btn-sm" id="btn-lock-immediately" style="width:100%;">🔒 Lock Screen Now</button>
            ` : ''}
          </div>
        </div>
      </div>
    `;
    const closeM = () => { root.innerHTML = ''; };
    root.querySelector('#lock-set-close').addEventListener('click', closeM);
    root.querySelector('#lock-set-backdrop').addEventListener('click', (e) => { if (e.target.id === 'lock-set-backdrop') closeM(); });
    root.querySelector('#form-set-local-pin')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pin = (new FormData(e.target).get('pin') || '').trim();
      if (pin.length < 4) return;
      const h = await hashPin(pin);
      localStorage.setItem(LOCAL_HASH_KEY, h);
      sessionStorage.setItem(SESSION_UNLOCKED_KEY, '1');
      window.AtelierUI?.toast('Private Passcode enabled! 🔒');
      closeM();
    });
    root.querySelector('#btn-remove-pin')?.addEventListener('click', () => {
      localStorage.removeItem(LOCAL_HASH_KEY);
      window.AtelierUI?.toast('Device passcode removed.');
      closeM();
    });
    root.querySelector('#btn-lock-immediately')?.addEventListener('click', () => {
      closeM();
      lockNow();
    });
  }

  async function initLockCheck() {
    // Immediate local lock check before network returns
    if (hasLocalPin() && !isSessionUnlocked()) {
      lockState.locked = true;
      renderLockOverlay();
    }
    if (window.AtelierStore?.isStaticHost?.() || (location.protocol !== 'http:' && location.protocol !== 'https:')) return;
    try {
      const r = await fetch('/api/auth', { cache: 'no-store' });
      if (!r.ok) return;
      const info = await r.json();
      lockState.serverPinRequired = !!info.pinRequired;
      if (lockState.serverPinRequired && !isSessionUnlocked()) {
        lockState.locked = true;
        renderLockOverlay();
      }
    } catch {}
  }

  window.AtelierLock = {
    getPinHeader,
    openSettingsModal,
    lockNow,
    isLocked: () => lockState.locked
  };

  initLockCheck();
})();
