
// chatterbox/frontend/pages/_app.js
// chatterbox/frontend/pages/_app.js
import { AuthProvider } from '../lib/AuthContext';
import '../styles/globals.css';
// Removed: axios.defaults.baseURL (now per-component for flexibility)

export default function App({ Component, pageProps }) {
  return (
    <AuthProvider>
      <Component {...pageProps} />
    </AuthProvider>
  );
}