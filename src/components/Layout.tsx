import { useEffect, useState, type FormEvent } from 'react';
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';

export function Layout() {
  const nav = useNavigate();
  const loc = useLocation();
  const [sp] = useSearchParams();
  const [q, setQ] = useState(loc.pathname === '/buscar' ? sp.get('q') ?? '' : '');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  useEffect(() => {
    if (loc.pathname !== '/buscar') setQ('');
  }, [loc.pathname]);

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    const t = q.trim();
    if (t.length >= 3) nav(`/buscar?q=${encodeURIComponent(t)}`);
  };

  return (
    <>
      <header className="barra">
        <div className="barra-inner">
          {loc.pathname !== '/' && (
            <button className="volver" onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))} aria-label="Volver">‹</button>
          )}
          <Link to="/" className="logo" aria-label="Inicio">🏀<span>Básquet AR</span></Link>
          <form className="buscador" onSubmit={buscar} role="search">
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Apellido del jugador o club…" aria-label="Buscar" />
          </form>
        </div>
      </header>
      <main className="contenido">
        <Outlet />
      </main>
      <footer className="pie">
        Datos de la Confederación Argentina de Básquetbol vía la app oficial CABB (Indalweb). Proyecto no oficial.
      </footer>
    </>
  );
}
