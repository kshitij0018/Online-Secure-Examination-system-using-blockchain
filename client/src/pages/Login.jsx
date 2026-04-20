import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, User } from 'lucide-react';
import { ApiError, apiPost } from '../utils/api';

const Login = () => {
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const data = await apiPost('/api/login', { id, password });
      login(data.user);

      if (data.user.role === 'student') navigate('/student/dashboard');
      else navigate('/teacher/dashboard');
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          setError('Invalid ID or password.');
        } else if (err.status === 0) {
          setError('Cannot reach backend. Please start the server on port 5000.');
        } else {
          setError(err.message || 'Login failed. Please try again.');
        }
      } else {
        setError('Unexpected error. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex items-center justify-center" style={{ minHeight: '80vh' }}>
      <div className="glass-panel" style={{ width: '100%', maxWidth: '400px' }}>
        <h2 className="text-3xl text-center mb-6">Welcome Back</h2>
        
        {error && <div className="alert alert-danger">{error}</div>}
        
        <form onSubmit={handleLogin}>
          <div>
            <label>ID / Roll Number</label>
            <div style={{ position: 'relative' }}>
              <User size={18} style={{ position: 'absolute', top: '14px', left: '12px', color: 'var(--text-secondary)' }} />
              <input 
                type="text" 
                className="input-field" 
                style={{ paddingLeft: '2.5rem' }}
                value={id}
                onChange={(e) => setId(e.target.value)}
                placeholder="Enter ID / Roll Number" 
                required 
              />
            </div>
          </div>
          
          <div>
            <label>Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} style={{ position: 'absolute', top: '14px', left: '12px', color: 'var(--text-secondary)' }} />
              <input 
                type="password" 
                className="input-field" 
                style={{ paddingLeft: '2.5rem' }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter Password" 
                required 
              />
            </div>
          </div>
          
          <button type="submit" className="btn w-full mt-4" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in...' : 'Login to System'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
