import Link from "next/link";

export default function ThemeIntrouvable() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border bg-white px-6 py-14 text-center">
      <h1 className="text-xl font-bold">Ce thème n’existe pas ou a été supprimé</h1>
      <Link href="/admin/themes" className="font-semibold text-sarcelle-texte underline-offset-4 hover:underline">
        Voir tous les thèmes
      </Link>
    </div>
  );
}
