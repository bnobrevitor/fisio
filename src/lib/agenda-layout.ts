// Distribui eventos sobrepostos em colunas lado a lado (como Google Agenda).

export type Slot = { id: string; start: number; end: number }; // minutos desde 00:00
export type Placed = Slot & { col: number; cols: number };

export function layoutOverlaps(events: Slot[]): Placed[] {
  const sorted = [...events].sort((a, b) => a.start - b.start || b.end - a.end);
  const out: Placed[] = [];
  let cluster: Placed[] = [];
  let clusterEnd = -1;

  const flush = () => {
    const cols = Math.max(1, ...cluster.map((e) => e.col + 1));
    for (const e of cluster) out.push({ ...e, cols });
    cluster = [];
  };

  for (const ev of sorted) {
    if (ev.start >= clusterEnd && cluster.length) flush();
    // Primeira coluna livre neste grupo.
    const busy = new Set(cluster.filter((c) => c.end > ev.start).map((c) => c.col));
    let col = 0;
    while (busy.has(col)) col++;
    cluster.push({ ...ev, col, cols: 1 });
    clusterEnd = Math.max(clusterEnd, ev.end);
  }
  if (cluster.length) flush();
  return out;
}
