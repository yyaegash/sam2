export default function RiskSummary({ scores, levels, thresholds }) {
  const items = [
    { key: "Cardio", label: "Cardio" },
    { key: "Diabete", label: "Diabète" },
    { key: "Depression", label: "Dépression" },
  ];

  return (
    <section className="mt-6 text-xs">
      <h3 className="font-semibold text-gray-600 mb-2">Résumé des risques</h3>
      <table className="w-full text-left border border-gray-200 rounded-lg overflow-hidden">
        <thead className="bg-gray-100 text-gray-700">
          <tr>
            <th className="px-2 py-1">Pathologie</th>
            <th className="px-2 py-1">Score</th>
            <th className="px-2 py-1">Niveau</th>
            <th className="px-2 py-1">Seuils</th>
          </tr>
        </thead>
        <tbody>
          {items.map(({ key, label }) => (
            <tr key={key} className="border-t">
              <td className="px-2 py-1">{label}</td>
              <td className="px-2 py-1">{scores[key] ?? 0}</td>
              <td className="px-2 py-1">{levels[key] ?? "—"}</td>
              <td className="px-2 py-1 text-gray-500">
                {thresholds[key]
                  ? `F≥${thresholds[key].Faible} · M≥${thresholds[key].Modere} · É≥${thresholds[key].Eleve}`
                  : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
