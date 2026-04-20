import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { LogOut, Box, Book } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="flex items-center gap-2">
        <Book className="text-accent-primary" size={28} />
        <h2 style={{ marginBottom: 0 }}>SecureExam <span className="text-secondary text-sm">Blockchain</span></h2>
      </div>
      
      <div className="flex items-center gap-6">
        <div className="nav-links">
          {user?.role === 'teacher' && <Link to="/teacher/dashboard">Dashboard</Link>}
          {user?.role === 'student' && <Link to="/student/dashboard">Dashboard</Link>}
          {user?.role === 'student' && (
            <Link to="/blockchain">
              <span className="flex items-center gap-1"><Box size={18} /> Blockchain</span>
            </Link>
          )}
        </div>
        
        <div className="flex items-center gap-4">
          <span className="text-sm text-secondary">Hello, {user?.name} ({user?.role})</span>
          <button className="btn secondary" style={{ padding: '0.4rem 1rem' }} onClick={handleLogout}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
