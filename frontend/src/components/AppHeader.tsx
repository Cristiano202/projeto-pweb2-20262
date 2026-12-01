import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from './ui';
import { useAppDispatch, useAppSelector } from '../store';
import { logout } from '../store/authSlice';
import './AppHeader.css';

interface AppHeaderProps {
  children?: ReactNode;
}

export function AppHeader({ children }: AppHeaderProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { token, perfil } = useAppSelector((state) => state.auth);

  if (!token) return null;

  async function sair() {
    await dispatch(logout()).unwrap();
    navigate(perfil === 'ADMIN' ? '/admin/login' : '/login', { replace: true });
  }

  return (
    <header className="app-header">
      <Link className="app-header__brand" to="/" aria-label="BRICS DO IF - tela inicial">
        <svg className="app-header__logo" viewBox="0 0 40 40" aria-hidden="true">
          <defs>
            <linearGradient id="brics-mark" x1="4" y1="2" x2="37" y2="39" gradientUnits="userSpaceOnUse">
              <stop stopColor="#267c56" />
              <stop offset="1" stopColor="#12392d" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" rx="12" fill="url(#brics-mark)" />
          <path d="M11 17h18l-1.5 14h-15L11 17Z" fill="white" />
          <path d="M16 17v-2a4 4 0 0 1 8 0v2" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M16 23h8" stroke="#a8d7a2" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span className="app-header__wordmark">
          <strong>BRICS</strong>
          <small>DO IF</small>
        </span>
      </Link>
      <div className="app-header__page-content">{children}</div>
      <Button type="button" variant="secondary" size="sm" onClick={sair}>Sair</Button>
    </header>
  );
}
