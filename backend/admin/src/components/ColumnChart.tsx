import { useId, useState } from 'react';

type Point = { label: string; name: string; value: number; date: string };

/** The numbers beside the chart: from the highest to 0 in round steps. */
function scale(highest: number, whole: boolean) {
  const most = Math.max(highest, whole ? 4 : 1);
  const power = 10 ** Math.floor(Math.log10(most / 5));
  const step = [1, 2, 5, 10].map((times) => times * power).find((size) => size >= most / 5 && (!whole || size >= 1))!;
  const count = Math.ceil(most / step);
  return Array.from({ length: count + 1 }, (_, index) => (count - index) * step);
}

/** One number for each day, week, month or year. The chosen period has the strong colour. */
export function ColumnChart({ title, total, points, chosen, format, onChoose }: { title: string; total: string; points: Point[]; chosen: string; format: (value: number) => string; onChoose: (date: string) => void }) {
  const [active, setActive] = useState<string | null>(null);
  const id = useId();
  const lines = scale(Math.max(...points.map((point) => point.value)), points.every((point) => Number.isInteger(point.value)));
  const top = lines[0];
  // Not more labels than fit, and always the last one.
  const every = points.length > 12 ? 3 : points.length > 7 ? 2 : 1;

  return (
    <section className="panel chart">
      <div className="panel-head"><h2 id={id}>{title}</h2><b>{total}</b></div>
      <div className="plot" role="group" aria-labelledby={id}>
        <div className="scale" aria-hidden="true">{lines.map((line) => <span key={line}>{format(line)}</span>)}</div>
        <div className="columns">
          <div className="grid" aria-hidden="true">{lines.map((line) => <i key={line} />)}</div>
          {points.map((point, index) => (
            <button key={point.date} type="button" className={point.date === chosen ? 'column chosen' : 'column'} aria-label={`${point.name}: ${format(point.value)}`} onClick={() => onChoose(point.date)}
              onPointerEnter={() => setActive(point.date)} onPointerLeave={() => setActive(null)} onFocus={() => setActive(point.date)} onBlur={() => setActive(null)}>
              <span className="track"><i style={{ height: `${(point.value / top) * 100}%` }} /></span>
              <span className="tick" aria-hidden="true">{(points.length - 1 - index) % every === 0 ? point.label : ''}</span>
              {active === point.date && <span className={`tip ${index < 2 ? 'start' : index > points.length - 3 ? 'end' : ''}`}><b>{format(point.value)}</b>{point.name}</span>}
            </button>
          ))}
        </div>
      </div>
      <details>
        <summary>Show as a table</summary>
        <table><tbody>{points.map((point) => <tr key={point.date}><td>{point.name}</td><td>{format(point.value)}</td></tr>)}</tbody></table>
      </details>
    </section>
  );
}
