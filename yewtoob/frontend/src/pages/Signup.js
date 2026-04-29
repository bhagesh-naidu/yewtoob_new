/* src/pages/Signup.js */
import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signup as signupApi } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

/**
 * Password strength rules — each rule has a label, regex test, and color.
 */
const PW_RULES = [
  { label: 'At least 8 characters',             test: (pw) => pw.length >= 8 },
  { label: 'One uppercase letter (A-Z)',         test: (pw) => /[A-Z]/.test(pw) },
  { label: 'One lowercase letter (a-z)',         test: (pw) => /[a-z]/.test(pw) },
  { label: 'One number (0-9)',                   test: (pw) => /[0-9]/.test(pw) },
  { label: 'One special character (!@#$%…)',     test: (pw) => /[!@#$%^&*()_+\-=\[\]{}|;:'",.<>?/`~]/.test(pw) },
];

function getStrengthLevel(password) {
  const passed = PW_RULES.filter((r) => r.test(password)).length;
  if (passed <= 1) return { level: 0, label: 'Very Weak', color: '#ef4444' };
  if (passed === 2) return { level: 1, label: 'Weak', color: '#f97316' };
  if (passed === 3) return { level: 2, label: 'Fair', color: '#f59e0b' };
  if (passed === 4) return { level: 3, label: 'Good', color: '#22c55e' };
  return { level: 4, label: 'Strong', color: '#10b981' };
}

export default function Signup() {
  const { login }     = useAuth();
  const navigate       = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);
  const [showPwRules, setShowPwRules] = useState(false);

  const strength = useMemo(() => getStrengthLevel(form.password), [form.password]);
  const allPassed = PW_RULES.every((r) => r.test(form.password));

  const handleChange = (e) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Client-side validation
    if (!allPassed) {
      return setError('Password does not meet all requirements.');
    }

    setLoading(true);
    try {
      const { token, user } = await signupApi(form);
      login(user, token);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-card__logo">
          <svg width="36" height="36" viewBox="0 0 32 32" fill="none">
            <rect width="32" height="32" rx="8" fill="#ff2b2b"/>
            <polygon points="12,9 25,16 12,23" fill="white"/>
          </svg>
          <span>YewToob</span>
        </div>

        <h1 className="auth-card__title">Create account</h1>
        <p className="auth-card__sub">Join YewToob for free</p>

        {error && <div className="auth-card__error">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-form__field">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              name="username"
              type="text"
              value={form.username}
              onChange={handleChange}
              placeholder="CoolCreator99"
              required
              minLength={3}
              autoComplete="username"
            />
          </div>

          <div className="auth-form__field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              required
              autoComplete="email"
            />
          </div>

          <div className="auth-form__field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              onFocus={() => setShowPwRules(true)}
              placeholder="Min 8 chars, uppercase, number, special"
              required
              minLength={8}
              autoComplete="new-password"
            />

            {/* ── Password strength indicator ──────────────── */}
            {showPwRules && form.password.length > 0 && (
              <div className="pw-strength">
                {/* Strength bar */}
                <div className="pw-strength__bar-wrap">
                  <div
                    className="pw-strength__bar"
                    style={{
                      width: `${((strength.level + 1) / 5) * 100}%`,
                      background: strength.color,
                    }}
                  />
                </div>
                <span className="pw-strength__label" style={{ color: strength.color }}>
                  {strength.label}
                </span>

                {/* Individual rules */}
                <ul className="pw-strength__rules">
                  {PW_RULES.map((rule) => {
                    const passed = rule.test(form.password);
                    return (
                      <li key={rule.label} className={`pw-rule ${passed ? 'pw-rule--pass' : 'pw-rule--fail'}`}>
                        <span className="pw-rule__icon">{passed ? '✓' : '✕'}</span>
                        {rule.label}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          <button type="submit" className="auth-form__submit" disabled={loading || !allPassed}>
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="auth-card__switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
