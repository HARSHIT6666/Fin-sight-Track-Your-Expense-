// components/layout/DashboardLayout.jsx
import React from 'react';
import Header from './Header';

export default function DashboardLayout({ children, activeTab, tabs, onTabChange }) {
  return (
    <div className="dashboard-root">
      <Header />
      <nav className="nav-tabs">
        {tabs.map((tab) => (
          <button
            key={tab}
            className={`tab${activeTab === tab ? ' active' : ''}`}
            onClick={() => onTabChange(tab)}
          >
            {tab}
          </button>
        ))}
      </nav>
      <main className="dashboard-main">{children}</main>
    </div>
  );
}
