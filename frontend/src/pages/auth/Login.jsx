import { useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, Mail, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { requestMagicLink } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await requestMagicLink(email);
      setSent(true);
    } catch (err) {
      setError(err.toString());
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center" style={{ minHeight: '100vh', padding: '1rem' }}>
      {/* Floating hearts background */}
      <div className="floating-hearts" aria-hidden="true">
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            className="text-primary"
            style={{
              position: 'absolute',
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              opacity: 0.1
            }}
            animate={{
              y: [-20, 20],
              rotate: [-10, 10]
            }}
            transition={{
              duration: 3 + Math.random() * 2,
              repeat: Infinity,
              repeatType: 'reverse',
              delay: Math.random() * 2
            }}
          >
            <Heart size={24 + Math.random() * 24} fill="currentColor" />
          </motion.div>
        ))}
      </div>

      <motion.div
        className="card-glass w-full text-center"
        style={{ maxWidth: '24rem', padding: '2rem' }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Logo */}
        <motion.div
          className="flex items-center justify-center gap-sm mb-lg"
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <Heart size={40} className="text-primary" fill="currentColor" />
          <Heart size={40} className="text-primary" fill="currentColor" style={{ marginLeft: '-1rem' }} />
        </motion.div>

        <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>ForUs</h1>
        <p className="text-muted" style={{ marginBottom: '2rem' }}>
          Your private space for two 💕
        </p>

        {!sent ? (
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '1rem' }}>
              <div className="flex items-center" style={{ position: 'relative' }}>
                <Mail
                  size={20}
                  className="text-muted"
                  style={{ position: 'absolute', left: '1rem' }}
                />
                <input
                  type="email"
                  className="input"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  style={{ paddingLeft: '3rem' }}
                />
              </div>
            </div>

            {error && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center"
                style={{ color: 'var(--error)', marginBottom: '1rem', fontSize: '0.875rem' }}
              >
                {error}
              </motion.p>
            )}

            <button
              type="submit"
              className="btn btn-primary w-full"
              disabled={loading}
            >
              {loading ? (
                <span className="spinner" style={{ width: '20px', height: '20px' }} />
              ) : (
                <>
                  Send Magic Link
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <div
              className="flex items-center justify-center"
              style={{
                width: '4rem',
                height: '4rem',
                margin: '0 auto 1rem',
                background: 'var(--success)',
                borderRadius: '50%',
                color: 'white'
              }}
            >
              <Mail size={28} />
            </div>
            <h2 style={{ marginBottom: '0.5rem' }}>Check your email!</h2>
            <p className="text-muted">
              We sent a magic link to <strong>{email}</strong>
            </p>
            <p className="text-muted" style={{ fontSize: '0.875rem', marginTop: '1rem' }}>
              Click the link in the email to sign in.
            </p>
            <button
              className="btn btn-ghost mt-lg"
              onClick={() => setSent(false)}
            >
              Use a different email
            </button>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
