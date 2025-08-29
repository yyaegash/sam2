const PATHO_KEYS = ["Cardio", "Diabete", "Depression"];

export default function Resultats({ report, downloadReport }) {
  return (
    <section id="rapport-sante" className="border rounded-xl p-4 space-y-3">
      <h2 className="text-lg font-semibold">Rapport généré</h2>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {PATHO_KEYS.map((k) => (
          <div key={k} className="border rounded-lg p-3">
            <p className="text-sm text-gray-500">{k}</p>
            <p className="text-xl font-semibold">Score: {report.scores[k]}</p>
            <p className="text-sm">Niveau: <strong>{report.niveaux[k]}</strong></p>
          </div>
        ))}
      </div>

      {report.explications?.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
          <p className="font-medium text-amber-900">Explications</p>
          <ul className="list-disc pl-5 text-sm text-amber-900">
            {report.explications.map((e, i) => (
              <li key={i}>
                <strong>{e.pathologie}</strong> — seuil <strong>{e.niveau}</strong> dépassé : {e.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      <details className="text-sm">
        <summary className="cursor-pointer select-none">Voir toutes les réponses</summary>
        <ul className="list-disc pl-5 mt-2">
          {report.reponses.map((r) => (
            <li key={r.id}>
              <span className="text-gray-500">[{r.id}]</span> {r.question} — <em>{String(r.reponse)}</em>
            </li>
          ))}
        </ul>
      </details>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => downloadReport(report)}
          className="px-3 py-2 rounded-lg border bg-gray-900 text-white"
        >
          Télécharger ce rapport
        </button>
      </div>
    </section>
  );
}
