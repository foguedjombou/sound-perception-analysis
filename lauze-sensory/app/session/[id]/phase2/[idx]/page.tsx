import { redirect } from 'next/navigation';

export default async function Phase2Redirect({
  params,
}: {
  params: Promise<{ id: string; idx: string }>;
}) {
  const { id, idx } = await params;
  redirect(`/session/${id}/phase1/${idx}`);
}
