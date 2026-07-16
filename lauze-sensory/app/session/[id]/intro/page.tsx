import { notFound } from 'next/navigation';
import Link from 'next/link';
import { query } from '@/lib/db';

export default async function IntroPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await query('SELECT id FROM sessions WHERE id = ?', [id]);
  if (!result.rows[0]) notFound();

  return (
    <main className="container">
      <h1>Expérience N°1: qualification du son</h1>
      <div className="welcome-intro">
        <p>
          Vous allez écouter une première série de sons, un par un. Pour
          chacun, vous donnerez votre impression immédiate : la qualité
          globale du son, puis quelques caractéristiques psychoacoustiques
          (sonie, hauteur, rugosité, tonalité, brillance…).
        </p>
        <p>
          Il n&apos;y a pas de bonne ou de mauvaise réponse : concentrez-vous
          sur ce que le son évoque pour vous, sans chercher à le comparer aux
          autres pour l&apos;instant.
        </p>
        <p>Vous pourrez réécouter chaque son autant de fois que nécessaire.</p>
      </div>
      <div className="page-actions">
        <Link href={`/session/${id}/phase2/0`} className="btn">
          Commencer
        </Link>
      </div>
    </main>
  );
}
