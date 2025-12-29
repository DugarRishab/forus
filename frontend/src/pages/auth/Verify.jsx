import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, CheckCircle, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Verify() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { verifyToken } = useAuth();
  const [status, setStatus] = useState('verifying'); // verifying, success, error
  const [error, setError] = useState('');

  useEffect(() => {
    const token = searchParams.get('token');
    
    if (!token) {
      setStatus('error');
      setError('No verification token provided');
      return;
    }

    verifyToken(token)
      .then(() => {
        setStatus('success');
        // Redirect after short delay to show success
        setTimeout(() => navigate('/', { replace: true }), 1500);
      })
      .catch((err) => {
        setStatus('error');
        setError(err.toString());
      });
  }, [searchParams, verifyToken, navigate]);

  return (
    <div className="flex flex-col items-center justify-center" style={{ minHeight: '100vh', padding: '1rem' }}>
      <motion.div
        className="card-glass text-center"
        style={{ maxWidth: '24rem', padding: '2rem', width: '100%' }}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        {status === 'verifying' && (
          <>
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 0.8, repeat: Infinity }}
            >
              <Heart size={48} className="text-primary" fill="currentColor" style={{ margin: '0 auto' }} />
            </motion.div>
            <h2 style={{ marginTop: '1rem' }}>Verifying...</h2>
            <p className="text-muted">Signing you in securely</p>
          </>
        )}

        {status === 'success' && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 10 }}
          >
            <div
              style={{
                width: '4rem',
                height: '4rem',
                margin: '0 auto 1rem',
                background: 'var(--success)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white'
              }}
            >
              <CheckCircle size={32} />
            </div>
            <h2>Welcome back! 💕</h2>
            <p className="text-muted">Redirecting you...</p>
          </motion.div>
        )}

        {status === 'error' && (
          <>
            <div
              style={{
                width: '4rem',
                height: '4rem',
                margin: '0 auto 1rem',
                background: 'var(--error)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white'
              }}
            >
              <XCircle size={32} />
            </div>
            <h2>Verification Failed</h2>
            <p className="text-muted" style={{ marginBottom: '1rem' }}>{error}</p>
            <button
              className="btn btn-primary"
              onClick={() => navigate('/auth/login')}
            >
              Try Again
            </button>
          </>
        )}
      </motion.div>
    </div>
  );
}
