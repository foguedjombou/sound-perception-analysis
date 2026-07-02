import { notFound } from 'next/navigation';
import db from '@/lib/db';

interface Session {
  participant: string;
  completed_at: string | null;
}

export default async function DonePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = db
    .prepare('SELECT participant, completed_at FROM sessions WHERE id = ?')
    .get(id) as Session | undefined;

  if (!session) notFound();

  return (
    <main className="container">
      <div className="confirmed">
        <h1>Merci, {session.participant}.</h1>
        {session.completed_at ? (
          <div className="check">Vos réponses ont bien été enregistrées.</div>
        ) : (
          <div className="alert alert-error">
            La sauvegarde finale a échoué. Veuillez contacter le responsable du
            protocole avant de quitter cette page.
          </div>
        )}
      </div>
    </main>
  );
}
