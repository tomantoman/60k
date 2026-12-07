import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <h1 className="text-2xl font-semibold">Хуудас олдсонгүй</h1>
      <p className="mt-2 text-zinc-500">Ийм хуудас байхгүй байна.</p>
      <Link href="/" className="mt-4 inline-block underline">
        Нүүр хуудас руу буцах
      </Link>
    </div>
  );
}
