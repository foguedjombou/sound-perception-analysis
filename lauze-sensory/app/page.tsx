import WelcomeForm from './components/WelcomeForm';

export default function Home() {
  return (
    <main className="container">
      <h1>Évaluation sensorielle des lauzes</h1>
      <div className="welcome-intro">
        <p>
          Vous allez écouter 5 sons de lauzes frappées au marteau et les évaluer
          en deux phases.
        </p>
        <p>
          <strong>Phase 1 — Écoute libre (5 sons) :</strong> pour chaque son,
          notez librement les mots qui vous viennent à l'esprit.
        </p>
        <p>
          <strong>Phase 2 — Notation structurée (les mêmes 5 sons) :</strong>
          positionnez 6 curseurs pour décrire chaque son selon des paires
          de qualités opposées.
        </p>
        <p>
          Durée estimée : 10 à 15 minutes. Vous pouvez réécouter chaque son
          autant de fois que vous le souhaitez. Utilisez de préférence un casque.
        </p>
      </div>
      <WelcomeForm />
    </main>
  );
}
