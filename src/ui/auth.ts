import type { User } from '@supabase/supabase-js';
import { signInWithEmail, signInWithGoogle, signOut, signUpWithEmail, onAuthStateChange } from '../auth';

type AuthMode = 'signin' | 'signup';

export function initAuthView(onAuthenticated: () => void): void {
  const authView = document.getElementById('auth-view')!;
  const appShell = document.getElementById('app-shell')!;
  const form = document.getElementById('auth-form') as HTMLFormElement;
  const emailInput = document.getElementById('auth-email') as HTMLInputElement;
  const passwordInput = document.getElementById('auth-password') as HTMLInputElement;
  const errorEl = document.getElementById('auth-error')!;
  const infoEl = document.getElementById('auth-info')!;
  const submitBtn = document.getElementById('auth-submit') as HTMLButtonElement;
  const userBadge = document.getElementById('user-badge')!;
  const logoutBtn = document.getElementById('logout-btn')!;

  let mode: AuthMode = 'signin';
  let appStarted = false;

  document.querySelectorAll<HTMLButtonElement>('.auth-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      mode = tab.dataset.mode as AuthMode;
      document.querySelectorAll('.auth-tab').forEach((t) => t.classList.toggle('active', t === tab));
      submitBtn.textContent = mode === 'signin' ? 'Entrar' : 'Criar conta';
      hideMessages();
    });
  });

  function hideMessages(): void {
    errorEl.classList.add('hidden');
    infoEl.classList.add('hidden');
  }

  function showError(message: string): void {
    errorEl.textContent = message;
    errorEl.classList.remove('hidden');
    infoEl.classList.add('hidden');
  }

  function showInfo(message: string): void {
    infoEl.textContent = message;
    infoEl.classList.remove('hidden');
    errorEl.classList.add('hidden');
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideMessages();
    submitBtn.disabled = true;
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
      } else {
        const { session } = await signUpWithEmail(email, password);
        if (!session) {
          showInfo('Conta criada! Verifique seu email para confirmar antes de entrar.');
        }
      }
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Não foi possível autenticar.');
    } finally {
      submitBtn.disabled = false;
    }
  });

  document.getElementById('auth-google')!.addEventListener('click', async () => {
    hideMessages();
    try {
      await signInWithGoogle();
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Não foi possível autenticar com Google.');
    }
  });

  logoutBtn.addEventListener('click', () => {
    signOut();
  });

  onAuthStateChange((user: User | null) => {
    if (user) {
      authView.classList.add('hidden');
      appShell.classList.remove('hidden');
      userBadge.textContent = user.email ?? '';
      userBadge.classList.remove('hidden');
      logoutBtn.classList.remove('hidden');
      if (!appStarted) {
        appStarted = true;
        onAuthenticated();
      }
    } else {
      authView.classList.remove('hidden');
      appShell.classList.add('hidden');
      userBadge.classList.add('hidden');
      logoutBtn.classList.add('hidden');
      if (appStarted) {
        // biblioteca em memória não sobrevive ao logout ainda (Fase de dados na nuvem cuida disso)
        window.location.reload();
      }
    }
  });
}
