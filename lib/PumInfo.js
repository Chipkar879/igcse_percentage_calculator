'use client';
const BANDS = [['A*', '90 to 100'], ['A', '80 to 89'], ['B', '70 to 79'], ['C', '60 to 69'], ['D', '50 to 59'], ['E', '40 to 49'], ['F', '30 to 39'], ['G', '20 to 29'], ['U', '0 to 19']];

export default function PumInfo() {
  return (
    <details className="card pum" open>
      <summary><b>What is PUM?</b></summary>
      <p className="mut" style={{ marginTop: 10 }}>
        PUM is the Percentage Uniform Mark. Cambridge turns your final result into a score from 0 to 100 so subjects and exam series can be compared fairly, even when the grade boundaries change.
      </p>
      <ol className="mut pumsteps">
        <li>Your raw marks in each paper are weighted and added up.</li>
        <li>That total is compared with the grade thresholds for the series to find your grade.</li>
        <li>Your position inside that grade decides your PUM, for example a B is always 70 to 79.</li>
      </ol>
      <div className="bandrow">{BANDS.map(([g, r]) => <span key={g}><b>{g}</b> {r}</span>)}</div>
      <p className="mut" style={{ marginTop: 10 }}>Results here are estimates until the official thresholds are published.</p>
    </details>
  );
}