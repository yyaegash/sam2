export default function Question({ question, value, onChange }) {
  const { ID, Question, Type, Options } = question;
  return (
    <div className="border rounded-xl p-4 hover:shadow-sm transition-shadow">
      <label htmlFor={ID} className="block font-medium mb-2">{Question}</label>
      {Type === "Oui/Non" ? (
        <div className="flex gap-4">
          {(Options || "Oui;Non").split(";").map((opt) => (
            <label key={opt} className="inline-flex items-center gap-2">
              <input
                type="radio"
                name={ID}
                id={`${ID}_${opt}`}
                value={opt}
                checked={value === opt}
                onChange={(e) => onChange(question, e.target.value)}
              />
              <span>{opt}</span>
            </label>
          ))}
        </div>
      ) : Type === "Numérique" ? (
        <input
          id={ID}
          type="number"
          value={value ?? ""}
          onChange={(e) => onChange(question, e.target.value === "" ? "" : Number(e.target.value))}
          className="w-40 border rounded-lg px-3 py-2"
          placeholder="Saisir une valeur"
        />
      ) : (
        <em className="text-gray-500 text-sm">Type non supporté: {Type}</em>
      )}
    </div>
  );
}
