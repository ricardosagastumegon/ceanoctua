import { Fragment, useMemo, useState, type ReactNode } from 'react';

export type DataTableColumn<T> = {
  key: string;
  header: string;
  className?: string;
  sortable?: boolean;
  accessor?: (row: T) => string | number | null | undefined;
  render?: (row: T) => ReactNode;
  /**
   * No dibujar esta columna en la tarjeta del teléfono. Para columnas de
   * relleno; lo que se oculta hay que poder vivir sin verlo, porque en el
   * teléfono no hay otra forma de alcanzarlo.
   */
  ocultaEnMovil?: boolean;
};

type DataTableProps<T> = {
  data: T[];
  columns: DataTableColumn<T>[];
  loading?: boolean;
  error?: string | null;
  emptyMessage?: string;
  rowKey: (row: T) => string;
  actions?: (row: T) => ReactNode;
  onRetry?: () => void;
  /**
   * Parte la tabla en bloques con su propio renglon de titulo. Devuelve el
   * nombre del bloque al que pertenece cada fila; cuando cambia respecto de
   * la anterior, se dibuja la cabecera.
   *
   * Solo se aplica con el orden de origen: en cuanto alguien ordena por una
   * columna los bloques dejarian de tener sentido, asi que desaparecen.
   */
  groupBy?: (row: T) => string;
};

type SortState = { key: string; dir: 'asc' | 'desc' } | null;

/**
 * LA MISMA LISTA, EN DOS FORMAS.
 *
 * En pantalla ancha es una tabla. En el teléfono es una tarjeta por fila.
 *
 * POR QUÉ NO BASTABA CON DEJARLA ENCOGER. Se midió: con ocho columnas y sus
 * acciones, la tabla de liquidaciones ocupa **941 px dentro de una caja de
 * 369 px** en un teléfono. El contenedor tenía `overflow-hidden`, así que
 * esos 572 px no estaban apretados —estaban **amputados**, sin forma de
 * llegar a ellos ni arrastrando—. «No puedo ver todo en el cel» era
 * literal: el total, el estado y los botones quedaban fuera de la hoja.
 *
 * Y TAMPOCO BASTABA CON PERMITIR EL ARRASTRE LATERAL. Con 941 px de
 * contenido, un teléfono enseña el 40 % de un renglón por vez y se pierde de
 * qué fila se está mirando. La tarjeta dice las ocho cosas de una fila sin
 * que haya que mover nada.
 *
 * LA TABLA SIGUE SIENDO LA TABLA de `sm` para arriba, y ahí ahora sí se
 * arrastra en lugar de cortarse: en tableta son 962 px en 747 px, y antes se
 * perdían 215.
 *
 * ORDENAR NO SE PIERDE. La cabecera de la tabla es donde vive el ordenamiento
 * y en el teléfono no hay cabecera, así que la tarjeta trae su propio
 * selector. Quitar una capacidad en silencio es peor que no tenerla.
 */
export function DataTable<T>({
  data,
  columns,
  loading,
  error,
  emptyMessage = 'Sin registros.',
  rowKey,
  actions,
  onRetry,
  groupBy,
}: DataTableProps<T>) {
  const [sort, setSort] = useState<SortState>(null);

  const sorted = useMemo(() => {
    if (!sort) return data;
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.accessor) return data;
    const dir = sort.dir === 'asc' ? 1 : -1;
    return [...data].sort((a, b) => {
      const av = col.accessor!(a);
      const bv = col.accessor!(b);
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (av < bv) return -1 * dir;
      if (av > bv) return 1 * dir;
      return 0;
    });
  }, [data, sort, columns]);

  function toggleSort(key: string) {
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, dir: 'asc' };
      if (prev.dir === 'asc') return { key, dir: 'desc' };
      return null;
    });
  }

  const totalCols = columns.length + (actions ? 1 : 0);
  const ordenables = columns.filter((c) => c.sortable && c.accessor);

  /** El contenido de una celda, igual en la tabla y en la tarjeta. */
  const celda = (col: DataTableColumn<T>, row: T): ReactNode =>
    col.render ? col.render(row) : col.accessor ? (col.accessor(row) ?? '—') : '—';

  // En la tarjeta: la primera columna es el título --en estas tablas siempre
  // es el identificador-- y la última va a su derecha, que es donde casi
  // siempre está el estado. El resto baja como etiqueta y valor.
  const visibles = columns.filter((c) => !c.ocultaEnMovil);
  const titulo = visibles[0];
  const derecha = visibles.length > 2 ? visibles[visibles.length - 1] : null;
  const resto = visibles.slice(1, derecha ? -1 : undefined);

  const aviso = (texto: string, tono: string) => (
    <p className={`px-4 py-8 text-center text-sm ${tono}`}>{texto}</p>
  );

  return (
    <div className="overflow-hidden rounded-card border border-sand bg-white shadow-sm">
      {/* ── Teléfono ──────────────────────────────────────────────── */}
      <div className="sm:hidden">
        {ordenables.length > 0 && !loading && !error && sorted.length > 0 && (
          <div className="flex items-center gap-2 border-b border-sand bg-sand-l/60 px-3 py-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-dark-3">
              Ordenar
            </span>
            <select
              value={sort?.key ?? ''}
              onChange={(e) =>
                setSort(e.target.value ? { key: e.target.value, dir: 'asc' } : null)
              }
              className="min-w-0 flex-1 rounded border border-sand bg-white px-2 py-1 text-xs"
            >
              <option value="">Por defecto</option>
              {ordenables.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.header}
                </option>
              ))}
            </select>
            {sort && (
              <button
                type="button"
                onClick={() => setSort({ key: sort.key, dir: sort.dir === 'asc' ? 'desc' : 'asc' })}
                className="rounded border border-sand px-2 py-1 text-xs text-dark-2"
                title={sort.dir === 'asc' ? 'De menor a mayor' : 'De mayor a menor'}
              >
                {sort.dir === 'asc' ? '▲' : '▼'}
              </button>
            )}
          </div>
        )}

        {loading ? (
          <ul className="divide-y divide-sand">
            {Array.from({ length: 3 }).map((_, i) => (
              <li key={i} className="space-y-2 px-3 py-3">
                <div className="h-3 w-1/3 animate-pulse rounded bg-sand" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-sand" />
              </li>
            ))}
          </ul>
        ) : error ? (
          <div className="px-4 py-8 text-center">
            <p className="text-sm text-rust">{error}</p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="mt-3 rounded-md border border-rust px-3 py-1 text-xs font-semibold text-rust hover:bg-rust-l"
              >
                Reintentar
              </button>
            )}
          </div>
        ) : sorted.length === 0 ? (
          aviso(emptyMessage, 'text-dark-3')
        ) : (
          <ul className="divide-y divide-sand">
            {sorted.map((row, i) => {
              const grupo = !sort && groupBy ? groupBy(row) : null;
              const abre = grupo !== null && (i === 0 || groupBy!(sorted[i - 1]) !== grupo);
              return (
                <Fragment key={rowKey(row)}>
                  {abre && (
                    <li className="border-y border-sand bg-sand-l/70 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-dark-3">
                      {grupo}
                    </li>
                  )}
                  <li className="px-3 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 text-sm font-semibold text-dark">
                        {titulo && celda(titulo, row)}
                      </div>
                      {derecha && <div className="shrink-0 text-right">{celda(derecha, row)}</div>}
                    </div>

                    {resto.length > 0 && (
                      <dl className="mt-2 space-y-1">
                        {resto.map((c) => (
                          <div key={c.key} className="flex items-baseline justify-between gap-3">
                            <dt className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-dark-3">
                              {c.header}
                            </dt>
                            <dd className="min-w-0 text-right text-sm text-dark">
                              {celda(c, row)}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    )}

                    {/*
                      Los botones vienen del módulo en su propio `flex`, pensado
                      para una celda ancha. Aquí se le pide que ajuste: cinco
                      botones no caben en 342 px de una sola línea.
                    */}
                    {actions && (
                      <div className="mt-2 whitespace-nowrap border-t border-sand-l pt-2 [&>*]:flex-wrap [&>*]:justify-end">
                        {actions(row)}
                      </div>
                    )}
                  </li>
                </Fragment>
              );
            })}
          </ul>
        )}
      </div>

      {/* ── Tableta y escritorio ──────────────────────────────────── */}
      <div className="hidden overflow-x-auto sm:block">
        <table className="min-w-full divide-y divide-sand text-sm">
          <thead className="bg-sand-l/60">
            <tr>
              {columns.map((col) => {
                const isSorted = sort?.key === col.key;
                return (
                  <th
                    key={col.key}
                    scope="col"
                    className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-dark-2 ${col.className ?? ''}`}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className="inline-flex items-center gap-1 hover:text-teal-d"
                      >
                        {col.header}
                        <span aria-hidden className="text-[10px] text-dark-3">
                          {isSorted ? (sort?.dir === 'asc' ? '▲' : '▼') : '↕'}
                        </span>
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
              {actions && (
                <th scope="col" className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-dark-2">
                  Acciones
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-sand">
            {loading ? (
              <SkeletonRows cols={totalCols} />
            ) : error ? (
              <tr>
                <td colSpan={totalCols} className="px-4 py-8 text-center">
                  <p className="text-sm text-rust">{error}</p>
                  {onRetry && (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="mt-3 rounded-md border border-rust px-3 py-1 text-xs font-semibold text-rust hover:bg-rust-l"
                    >
                      Reintentar
                    </button>
                  )}
                </td>
              </tr>
            ) : sorted.length === 0 ? (
              <tr>
                <td colSpan={totalCols} className="px-4 py-10 text-center text-sm text-dark-3">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              sorted.map((row, i) => {
                const grupo = !sort && groupBy ? groupBy(row) : null;
                const abre = grupo !== null && (i === 0 || groupBy!(sorted[i - 1]) !== grupo);
                return (
                  <Fragment key={rowKey(row)}>
                    {abre && (
                      <tr>
                        <th
                          colSpan={totalCols}
                          scope="colgroup"
                          className="border-y border-sand bg-sand-l/70 px-4 py-1.5 text-left text-[11px] font-extrabold uppercase tracking-wider text-dark-3"
                        >
                          {grupo}
                        </th>
                      </tr>
                    )}
                    <tr className="hover:bg-sand-l/40">
                      {columns.map((col) => (
                        <td key={col.key} className={`px-4 py-3 align-top text-dark ${col.className ?? ''}`}>
                          {celda(col, row)}
                        </td>
                      ))}
                      {/*
                        `whitespace-nowrap`: a 1280 px los botones se partían en
                        dos renglones --el ícono arriba y «FIRMA» abajo-- porque
                        la columna se encogía antes que el resto. Un botón no es
                        texto corrido; si no cabe, que empuje.
                      */}
                      {actions && (
                        <td className="whitespace-nowrap px-4 py-3 text-right">{actions(row)}</td>
                      )}
                    </tr>
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SkeletonRows({ cols }: { cols: number }) {
  return (
    <>
      {Array.from({ length: 3 }).map((_, i) => (
        <tr key={i}>
          {Array.from({ length: cols }).map((__, j) => (
            <td key={j} className="px-4 py-3">
              <div className="h-3 w-3/4 animate-pulse rounded bg-sand" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
