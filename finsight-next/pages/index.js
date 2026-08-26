// pages/index.js  — maps "/" to the Welcome component
import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../context/AuthContext';
import Welcome from '../components/Welcome';

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) router.replace('/dashboard');
  }, [user, loading, router]);

  if (loading) return (
    <div className="app-loader">
      <div className="loader-logo">💎</div>
      <div className="loader-dots"><span /><span /><span /></div>
    </div>
  );

  return <Welcome />;
}
