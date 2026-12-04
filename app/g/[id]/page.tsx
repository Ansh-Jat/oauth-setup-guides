import { notFound } from "next/navigation";
import { loadGuide } from "@/lib/store";
import { GuideView } from "@/components/GuideView";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const g = await loadGuide((await params).id);
  if (!g) notFound();
  return <GuideView g={g} />;
}
