import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { FasesGrupos } from '../api/types';
import type { Seleccion } from '../api/hooks';
import { titleCase } from '../lib/format';
import { Select, useParam } from './ui';

/**
 * Resuelve la fase/grupo/ronda a mostrar (URL > fase actual del servidor > primera)
 * y devuelve los selectores. Muchas categorías vienen con faseActual = null.
 */
export function useSeleccionFase(data: FasesGrupos | undefined) {
  const [sp, setSp] = useSearchParams();
  const faseP = sp.get('fase');
  const [grupoP, setGrupo] = useParam('grupo');
  const [rondaP, setRonda] = useParam('ronda');
  // Cambiar de fase limpia grupo, ronda y jornada.
  const setFase = (v: string) => {
    const n = new URLSearchParams(sp);
    n.set('fase', v);
    n.delete('grupo');
    n.delete('ronda');
    n.delete('jornada');
    setSp(n, { replace: true });
  };

  const fases = data?.listaFasesGrupo ?? [];
  const fase =
    fases.find((f) => f.IdFase === faseP) ??
    fases.find((f) => f.IdFase === data?.faseActual) ??
    fases[0];
  const grupo =
    fase?.Grupos.find((g) => g.IdGrupo === grupoP) ??
    fase?.Grupos.find((g) => g.IdGrupo === data?.grupoActual) ??
    fase?.Grupos[0];
  const ronda = fase?.Rondas.find((r) => r.IdRonda === rondaP) ?? fase?.Rondas[0];

  const seleccion: Seleccion | null = useMemo(
    () => (fase ? { fase: fase.IdFase, grupo: grupo?.IdGrupo ?? '', ronda: ronda?.IdRonda ?? '', tipo: fase.TipoFase } : null),
    [fase?.IdFase, grupo?.IdGrupo, ronda?.IdRonda, fase?.TipoFase],
  );

  const selectores = fase ? (
    <div className="selectores">
      <Select label="Fase" value={fase.IdFase}
        onChange={(v) => { setFase(v); }}
        opciones={fases.map((f) => ({ value: f.IdFase, label: titleCase(f.NombreFase) }))} />
      <Select label="Grupo" value={grupo?.IdGrupo ?? ''} onChange={setGrupo}
        opciones={fase.Grupos.map((g) => ({ value: g.IdGrupo, label: titleCase(g.NombreGrupo) }))} />
    </div>
  ) : null;

  return { seleccion, fase, grupo, ronda, selectores, setRonda };
}
