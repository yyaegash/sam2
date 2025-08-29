import React, { useEffect, useMemo, useState } from "react";
import Question from "./Question";
import Resultats from "./Resultats";
import RiskSummary from "./RiskSummary";
import "../styles/form.css"; // <-- import du CSS

// --- Constantes ---
const PATHO_KEYS = ["Cardio", "Diabete", "Depression"];


// --- Règles de pondération ---
function parseWeightRule(ruleStr) {
  if (!ruleStr) return [];
  return ruleStr.split("|").map((chunk) => {
    const [condRaw, scoreRaw] = chunk.split("=");
    const score = Number(scoreRaw ?? 0);
    const cond = (condRaw || "").trim();

    if (cond.toLowerCase() === "sinon") return { test: () => true, score };
    if (cond.startsWith("Valeur")) {
      const m = cond.match(/^Valeur\s*(>=|<=|>|<|==)\s*(.+)$/);
      if (m) {
        const [, op, rhsRaw] = m;
        const rhs = Number(rhsRaw);
        return { test: (v) => compareNumeric(Number(v), op, rhs), score };
      }
    }
    return { test: (v) => String(v).trim() === cond, score };
  });
}
function compareNumeric(v, op, rhs) {
  switch (op) {
    case ">": return v > rhs;
    case ">=": return v >= rhs;
    case "<": return v < rhs;
    case "<=": return v <= rhs;
    case "==": return v === rhs;
    default: return false;
  }
}


export default function FormulaireSante() {
  const [rawQuestions, setRawQuestions] = useState([]);
  const [thresholds, setThresholds] = useState({});
  const [answers, setAnswers] = useState({});
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // --- Load CSV ---
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [qRes, sRes] = await Promise.all([
          fetch("/questions.csv"),
          fetch("/seuils.csv"),
        ]);
        const [qText, sText] = await Promise.all([qRes.text(), sRes.text()]);
        if (cancelled) return;
        setRawQuestions(parseCSV(qText));
        setThresholds(mapThresholds(parseCSV(sText)));
        setLoading(false);
      } catch (e) {
        console.error(e);
        if (!cancelled) {
          setError("Échec de chargement des CSV.");
          setLoading(false);
        }
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const visibleQuestions = useMemo(
    () => rawQuestions.filter((q) => checkCondition(q.Condition, answers)),
    [rawQuestions, answers]
  );

  // Nettoyer réponses invisibles
  useEffect(() => {
    const visibleIds = new Set(visibleQuestions.map((q) => q.ID));
    setAnswers((prev) => {
      const next = { ...prev };
      Object.keys(prev).forEach((k) => { if (!visibleIds.has(k)) delete next[k]; });
      return next;
    });
  }, [visibleQuestions]);

  // --- Scores & niveaux ---
  const { scores, levels, hasHighAlert } = useMemo(() => {
    const sc = { Cardio: 0, Diabete: 0, Depression: 0 };
    for (const q of rawQuestions) {
      if (!checkCondition(q.Condition, answers)) continue;
      const val = answers[q.ID];
      if (val === undefined || val === "") continue;
      for (const key of PATHO_KEYS) {
        const wStr = (q[`Poids_${key}`] || "").trim();
        if (wStr) sc[key] += evalRuleForValue(wStr, val);
      }
    }
    const lvls = {};
    let anyHigh = false;
    for (const k of PATHO_KEYS) {
      const t = thresholds[k] || { Faible: 0, Modere: 999, Eleve: 9999 };
      const score = sc[k] ?? 0;
      const level = score >= t.Eleve ? "Élevé" : score >= t.Modere ? "Modéré" : "Faible";
      lvls[k] = level;
      if (level === "Élevé") anyHigh = true;
    }
    return { scores: sc, levels: lvls, hasHighAlert: anyHigh };
  }, [rawQuestions, answers, thresholds]);

  // --- Actions ---
  function handleAnswerChange(q, value) {
    setAnswers((prev) => ({ ...prev, [q.ID]: value }));
  }
  function resetForm() {
    setAnswers({});
    setReport(null);
  }
  function buildReport() {
    const answered = rawQuestions
      .filter((q) => checkCondition(q.Condition, answers))
      .map((q) => ({ id: q.ID, question: q.Question, reponse: answers[q.ID] ?? null }));

    const explications = [];
    for (const k of PATHO_KEYS) {
      const t = thresholds[k];
      if (!t) continue;
      const s = scores[k] ?? 0;
      if (s >= t.Eleve && t.Explication_Eleve) {
        explications.push({ pathologie: k, niveau: "Élevé", message: t.Explication_Eleve });
      } else if (s >= t.Modere && t.Explication_Modere) {
        explications.push({ pathologie: k, niveau: "Modéré", message: t.Explication_Modere });
      }
    }

    return {
      horodatage: new Date().toISOString(),
      scores: { ...scores },
      niveaux: { ...levels },
      alerte: hasHighAlert ? "Alerte: risque élevé détecté" : "Aucune alerte de niveau élevé",
      explications,
      reponses: answered,
    };
  }
  function downloadReport(custom) {
    const reportToSave = custom || buildReport();
    const blob = new Blob([JSON.stringify(reportToSave, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rapport_sante_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
  function handleSubmit(e) {
    e.preventDefault();
    const r = buildReport();
    setReport(r);
    downloadReport(r);
    setTimeout(() => {
      document.getElementById("rapport-sante")?.scrollIntoView({ behavior: "smooth" });
    }, 50);
  }

  // --- Rendu ---
  if (loading) return <p>Chargement…</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <div className="app-container">
      <h1 className="text-2xl font-bold">Évaluation initiale – Formulaire Santé</h1>

      {hasHighAlert && (
       <div className="alert-box">
         <p className="alert-title">⚠️ Alerte praticien</p>
         <p className="alert-text">
           Au moins une pathologie présente un risque <strong>Élevé</strong>.
         </p>
       </div>
     )}

      <form onSubmit={handleSubmit}>
        {visibleQuestions.map((q) => (
          <Question
            key={q.ID}
            question={q}
            value={answers[q.ID]}
            onChange={handleAnswerChange}
          />
        ))}

        <div className="buttons">
          <button type="submit">Soumettre & générer le rapport</button>
          <button
            type="button"
            onClick={() => downloadReport()}
            className="download-btn"
          >
            Télécharger (JSON)
          </button>
          <button
            type="button"
            onClick={resetForm}
            className="reset-btn"
          >
            Réinitialiser
          </button>
        </div>
      </form>

      <RiskSummary scores={scores} levels={levels} thresholds={thresholds} />

      {report && <Resultats report={report} downloadReport={downloadReport} />}
    </div>
  );
  }

/**
 * Parse un fichier CSV et retourne une Promise avec les données filtrées.
 */
function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/);
  const headers = lines[0].split(",");
  return lines.slice(1).map((line) => {
    const cells = line.split(",");
    const obj = {};
    headers.forEach((h, i) => {
      obj[h.trim()] = (cells[i] ?? "").trim();
    });
    return obj;
  });
}

/**
 * Évalue une règle du type "Oui:2;Non:0" pour une valeur donnée.
 */
function evalRuleForValue(ruleStr, value) {
  for (const r of parseWeightRule(ruleStr)) if (r.test(value)) return r.score;
  return 0;
}


/**
 * Vérifie si une question doit être affichée selon une condition.
 */
function checkCondition(condition, answers) {
  if (!condition || condition === "-") return true;
  return condition.split("&").every((part) => {
    const [qid, expected] = part.split("=").map((s) => s.trim());
    return String(answers[qid] ?? "") === (expected ?? "");
  });
}


// --- Mapping seuils ---
function mapThresholds(rows) {
  const orderMap = { "Pathologie A": "Cardio", "Pathologie B": "Diabete", "Pathologie C": "Depression" };
  const out = {};
  rows.forEach((r) => {
    const key = orderMap[r.Pathologie?.trim()] || r.Pathologie?.trim();
    if (!key) return;
    out[key] = {
      Faible: Number(r.Faible ?? 0),
      Modere: Number(r.Modere ?? 0),
      Eleve: Number(r.Eleve ?? 0),
      Explication_Modere: r.Explication_Modere || "",
      Explication_Eleve: r.Explication_Eleve || "",
    };
  });
  return out;
}