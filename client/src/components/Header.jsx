import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

export function Header() {
  const { user, logout } = useAuth();

  return (
    <header className="header">
      <Link to="/" className="brand">
        <img src="/favicon.svg" alt="" width="28" height="28" />
        GoneTomorrow
      </Link>
      {user && (
        <>
          <nav className="nav">
            <NavLink to="/" end>
              Map
            </NavLink>
            <NavLink to="/handovers">Handovers</NavLink>
            <NavLink to="/people">People</NavLink>
            <NavLink to="/services">Services</NavLink>
            <NavLink to="/import">From GitHub</NavLink>
          </nav>
          <div className="header-user">
            <span>{user.name}</span>
            <button type="button" className="button-plain" onClick={logout}>
              Log out
            </button>
          </div>
        </>
      )}
    </header>
  );
}
