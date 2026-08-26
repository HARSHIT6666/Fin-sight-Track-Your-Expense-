// components/layout/Header.jsx
import React from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../../context/AuthContext';

export default function Header() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.replace('/');
  };

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : 'U';

  return (
    <header className="app-header">
      <div className="header-logo">
        <div className="logo-mark">💎</div>
        <span className="logo-text">FinSight</span>
      </div>
      <div className="header-right">
        {user && (
          <>
            <div className="user-pill">
              <div className="user-avatar initials">{initials}</div>
              <span className="user-name">{(user.name || 'User').split(' ')[0]}</span>
            </div>
            <button className="btn-ghost" onClick={handleLogout}>Sign out</button>
          </>
        )}
      </div>
    </header>
  );
}
