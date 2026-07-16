import { notFound } from 'next/navigation';
import Link from 'next/link';
import { query } from '@/lib/db';
import { PAGE2_SOUND_COUNT } from '@/lib/questionnaire';

export default async function TransitionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await query('SELECT id FROM sessions WHERE id = ?', [id]);
  if (!result.rows[0]) notFound();

  return (
    <main className="container">
      <h1>Expérimentation N°1: Qualification des Lauzes</h1>
      <div className="welcome-intro">
        <p>
          Vous allez maintenant écouter une nouvelle série de sons provenant
          de la même lauze. Cette fois, vous porterez un jugement sur
          l&apos;ensemble : la cohérence entre les sons, leurs variations
          d&apos;un son à l&apos;autre, ainsi que des hypothèses sur la nature
          et la qualité de la pierre.
        </p>
        <p>
          Là encore, il n&apos;y a pas de bonne ou de mauvaise réponse : fiez-vous
          à votre ressenti.
        </p>
        <p>Vous pourrez réécouter chaque son autant de fois que nécessaire.</p>
      </div>
      <div className="page-actions">
        <Link href={`/session/${id}/phase1/${PAGE2_SOUND_COUNT}`} className="btn">
          Continuer
        </Link>
      </div>
    </main>
  );
}
