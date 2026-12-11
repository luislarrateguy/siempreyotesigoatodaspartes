import { useEffect, useState, type FormEvent } from 'react';
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';

/** Caja de búsqueda con botón. La usan la barra superior y la página inicial. */
export function CajaBusqueda({ grande, autoFocus }: { grande?: boolean; autoFocus?: boolean }) {
  const nav = useNavigate();
  const loc = useLocation();
  const [sp] = useSearchParams();
  const [q, setQ] = useState(loc.pathname === '/buscar' ? sp.get('q') ?? '' : '');
  const [aviso, setAviso] = useState(false);

  useEffect(() => {
    if (loc.pathname !== '/buscar') setQ('');
  }, [loc.pathname]);

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    const t = q.trim();
    if (t.length < 3) {
      setAviso(true);
      return;
    }
    setAviso(false);
    (document.activeElement as HTMLElement | null)?.blur(); // cierra el teclado en el celular
    nav(`/buscar?q=${encodeURIComponent(t)}`);
  };

  return (
    <form className={grande ? 'buscador grande' : 'buscador'} onSubmit={buscar} role="search">
      <input type="search" value={q} autoFocus={autoFocus} enterKeyHint="search"
        onChange={(e) => { setQ(e.target.value); setAviso(false); }}
        placeholder="Apellido del jugador o club…" aria-label="Buscar" />
      <button type="submit" aria-label="Buscar">{grande ? 'Buscar' : '🔍'}</button>
      {aviso && <span className="aviso-busqueda">Escribí al menos 3 letras</span>}
    </form>
  );
}

export function Layout() {
  const nav = useNavigate();
  const loc = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  return (
    <>
      <header className="barra">
        <div className="barra-inner">
          {loc.pathname !== '/' && (
            <button className="volver" onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))} aria-label="Volver">‹</button>
          )}
          <Link to="/" className="logo" aria-label="Inicio">🏀<span>Básquet AR</span></Link>
          <CajaBusqueda key={loc.pathname} />
        </div>
      </header>
      <main className="contenido">
        <Outlet />
      </main>
      <footer className="pie">Proyecto no oficial, sin relación con la Confederación Argentina de Básquetbol.</footer>
    </>
  );
}
