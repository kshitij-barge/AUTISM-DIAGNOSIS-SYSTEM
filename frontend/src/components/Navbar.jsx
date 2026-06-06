import { Link } from 'react-router-dom';
import './Navbar.css';

function Navbar() {
  return (
    <nav className="navbar">
      <div className="navbar-logo">
        🧠 NeuroDiagnose
      </div>
      <div className="navbar-links">
        <Link to="/" className="nav-link">Scanner</Link>
        <Link to="/about" className="nav-link">About Model</Link>
        <Link to="/history" className="nav-link">History</Link>
      </div>
    </nav>
  );
}

export default Navbar;