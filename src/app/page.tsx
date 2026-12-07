import { Card, NAV_ITEMS, PageHeader, Tag } from "@/components/ui";

export default function Home() {
  return (
    <>
      <PageHeader
        title="UniHub"
        subtitle="Хичээлээ мэдэж ав, тухайн хичээлийг үзсэн ментороо ол, багш нар хэрхэн заадгийг судал."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        {NAV_ITEMS.map((item) => (
          <Card key={item.href} href={item.href}>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold">{item.label}</h2>
              {item.soon && <Tag>Тун удахгүй</Tag>}
            </div>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{item.blurb}</p>
          </Card>
        ))}
      </div>
    </>
  );
}
