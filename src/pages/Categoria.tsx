import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useCategoria, useFasesCategoria, usePartidosCategoria } from '../api/hooks';
import { useSeleccionFase } from '../components/Fases';
import { ListaPartidos } from '../components/Partidos';
import { Rankings, TablaPosiciones } from '../components/Tablas';
import { Cabecera, Chip, ErrorBox, Loading, Tabs, useParam, useTab, Vacio } from '../components/ui';
import { titleCase } from '../lib/format';

const TABS = [
  { id: 'partidos', label: 'Partidos' },
  { id: 'tabla', label: 'Posiciones' },
  { id: 'estadisticas', label: 'Estadísticas' },
] as const;
type Tab = (typeof TABS)[number]['id'];

function Partidos({ id, seleccion, rondas, ronda, setRonda }: {
  id: string; seleccion: ReturnType<typeof useSeleccionFase>['seleccion'];
  rondas: { IdRonda: string; NombreRonda: string }[]; ronda?: string; setRonda: (v: string | null) => void;
}) {
  const r = usePartidosCategoria(id, seleccion);
  const [jornadaP, setJornada] = useParam('jornada');

  const jornadas = useMemo(() => {
    const s = new Set<number>();
    (r.data?.partidos ?? []).forEach((p) => p.NumeroJornada && s.add(p.NumeroJornada));
    return [...s].sort((a, b) => a - b);
  }, [r.data]);

  if (r.isLoading) return <Loading />;
  if (r.isError) return <ErrorBox error={r.error} reintentar={() => r.refetch()} />;

  const esPlayoff = seleccion?.tipo === 'PLAYOFF';
  const actual = Number(jornadaP) || r.data?.jornadaActual || jornadas[jornadas.length - 1];
  const partidos = (r.data?.partidos ?? []).filter((p) => esPlayoff || jornadas.length <= 1 || p.NumeroJornada === actual);

  return (
    <div>
      {esPlayoff && rondas.length > 1 && (
        <div className="chips">
          {rondas.map((x) => (
            <button key={x.IdRonda} className={x.IdRonda === ronda ? 'chip activa' : 'chip'} onClick={() => setRonda(x.IdRonda)}>
              {titleCase(x.NombreRonda)}
            </button>
          ))}
        </div>
      )}
      {!esPlayoff && jornadas.length > 1 && (
        <div className="chips jornadas" role="tablist" aria-label="Jornadas">
          {jornadas.map((j) => (
            <button key={j} className={j === actual ? 'chip activa' : 'chip'} onClick={() => setJornada(String(j))}>{j}</button>
          ))}
        </div>
      )}
      {partidos.length ? <ListaPartidos partidos={partidos} /> : <Vacio>No hay partidos cargados.</Vacio>}
    </div>
  );
}

export function CategoriaPage() {
  const { id = '' } = useParams();
  const cat = useCategoria(id);
  const fases = useFasesCategoria(id);
  const { seleccion, fase, grupo, ronda, selectores, setRonda } = useSeleccionFase(fases.data);
  const [tab, setTab] = useTab<Tab>(TABS.map((t) => t.id), 'partidos');

  if (cat.isLoading) return <Loading />;
  if (cat.isError || !cat.data) return <ErrorBox error={cat.error} reintentar={() => cat.refetch()} />;
  const c = cat.data;

  return (
    <div>
      <Cabecera titulo={titleCase(c.NombreCategoria)}
        entidad={{ tipo: 'categoria', id, nombre: c.NombreCategoria, sub: c.NombreCompeticion }}>
        <Chip>{titleCase(c.NombreCompeticion)}</Chip>
        <Chip>{titleCase(c.NombreDelegacion)}</Chip>
      </Cabecera>

      {fases.isLoading ? <Loading texto="Cargando fases…" /> : fases.isError ? <ErrorBox error={fases.error} /> : !fase ? (
        <Vacio>Esta categoría todavía no tiene fases cargadas.</Vacio>
      ) : (
        <>
          {selectores}
          <Tabs tabs={TABS} actual={tab} onChange={setTab} />
          {tab === 'partidos' && <Partidos id={id} seleccion={seleccion} rondas={fase.Rondas} ronda={ronda?.IdRonda} setRonda={setRonda} />}
          {tab === 'tabla' && <TablaPosiciones grupo={grupo?.IdGrupo} tipo={fase.TipoFase} />}
          {tab === 'estadisticas' && <Rankings seleccion={seleccion} />}
        </>
      )}
    </div>
  );
}
