// pages/dashboard.js — protected route
import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../context/AuthContext';
import Dashboard from '../components/Dashboard';

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace('/');
  }, [user, loading, router]);

  if (loading || !user) return (
    <div className="app-loader">
      <div className="loader-logo">💎</div>
      <div className="loader-dots"><span /><span /><span /></div>
    </div>
  );

  return <Dashboard />;
}
