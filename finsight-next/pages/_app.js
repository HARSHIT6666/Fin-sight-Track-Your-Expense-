// pages/_app.js
import { AuthProvider } from '../context/AuthContext';
import '../styles/dashboard.css';

export default function MyApp({ Component, pageProps }) {
  return (
    <AuthProvider>
      <Component {...pageProps} />
    </AuthProvider>
  );
}
