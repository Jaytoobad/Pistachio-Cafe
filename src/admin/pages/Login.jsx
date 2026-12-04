import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { signIn } from '../../lib/services/auth';
import PasswordInput from '../../lib/components/PasswordInput';
import { useToast } from '../../lib/context/ToastContext';
import SeedIcon from '../../storefront/components/SeedIcon';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  async function handleSubmit(e) {
    e.preventDefault();
    const emailValue = email.trim();
    const passwordValue = password;
    if (!emailValue || !passwordValue) { setError('Enter your email and password.'); return; }
    setLoading(true);
    setError('');
    try {
      await signIn({ email: emailValue, password: passwordValue });
      navigate('/admin/today', { replace: true });
    } catch (err) {
      const message = err?.message || 'Login failed. Try again.';
      setError(message);
      showToast(message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <meta name="robots" content="noindex" />
      <aside className="auth-art" aria-hidden="true">
        <div className="auth-arch">
          <img src="/images/hero/hero-pistachio-cup.jpg" alt="" width="768" height="768" />
        </div>
        <SeedIcon className="auth-seed s1" size={34} />
        <SeedIcon className="auth-seed s2" size={22} />
        <SeedIcon className="auth-seed s3" size={44} />
        <SeedIcon className="auth-seed s4" size={26} />
        <p className="auth-art-line">Elegance you can taste</p>
      </aside>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <img className="auth-logo-img" src="/images/brand/logo.svg" alt="Pistachio Caf&eacute;" />
        <h1>Welcome back</h1>
        <p className="auth-lead">Sign in to see today&rsquo;s orders and keep the menu fresh.</p>
        <div className="form-group">
          <label htmlFor="admin-email">Email address</label>
          <input id="admin-email" name="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="field-input" />
        </div>
        <div className="form-group">
          <label htmlFor="admin-password">Password</label>
          <PasswordInput id="admin-password" name="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-block" disabled={loading} type="submit">{loading ? 'Signing in\u2026' : 'Sign in'}</button>
        <p className="auth-hint">Staff accounts only.</p>
      </form>
    </div>
  );
}
