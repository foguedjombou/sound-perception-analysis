import WelcomeForm from './components/WelcomeForm';

export const dynamic = 'force-dynamic';

export default function Home() {
  return (
    <main className="container">
      <h1> Expérience N°1: Évaluation sensorielle des lauzes</h1>
      <div className="welcome-intro">
        <p>
          Vous allez écouter <strong>6 sons</strong> de lauzes frappées au marteau
          et compléter un questionnaire d'évaluation psychoacoustique pour chacun.
        </p>
        <p>
          Pour chaque son, vous remplirez une impression globale, des descripteurs
          libres, des descripteurs psychoacoustiques et des hypothèses sur la pierre.
          À la fin, une comparaison entre les sons vous sera demandée.
        </p>
        <p>
          Durée estimée : 20 à 30 minutes. Vous pouvez réécouter chaque son
          autant de fois que vous le souhaitez.
          <strong> L'utilisation d'un casque est recommandée.</strong>
        </p>
      </div>
      <WelcomeForm />
    </main>
  );
}
