'use client';
const BANDS = [['A*', '90-100'], ['A', '80-89'], ['B', '70-79'], ['C', '60-69'], ['D', '50-59'], ['E', '40-49'], ['F', '30-39'], ['G', '20-29'], ['U', '0-19']];

export default function PumInfo() {
  return (
    <details className="card pum">
      <summary><b>New here? PUM in 10 seconds</b></summary>
      <p className="mut" style={{ marginTop: 10 }}>
        PUM turns your result into a score out of 100, so every subject can be compared fairly. Your marks decide your grade, and where you sit inside that grade decides the exact number. A high B is a 79, a low B is a 70.
      </p>
      <div className="bandrow" style={{ marginTop: 10 }}>{BANDS.map(([g, r]) => <span key={g}><b>{g}</b> {r}</span>)}</div>
      <p className="mut" style={{ marginTop: 10 }}>Estimates until Cambridge publishes the real thresholds.</p>
    </details>
  );
}