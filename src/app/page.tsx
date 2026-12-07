import { ListContainer, ListRow, NAV_ITEMS, PageHeader, Tag } from "@/components/ui";

export default function Home() {
  return (
    <>
      <PageHeader
        title="UFE · ISM"
        subtitle="Мэдээллийн системийн менежментийн тэнхим (ISMD) — хичээл, багш, менторуудын нэгдсэн мэдээлэл."
      />
      <ListContainer>
        {NAV_ITEMS.map((item) => (
          <ListRow key={item.href} href={item.href}>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h2 className="font-semibold text-ufe-blue dark:text-white">{item.label}</h2>
                {item.soon && <Tag>Тун удахгүй</Tag>}
              </div>
              <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">{item.blurb}</p>
            </div>
            <span className="shrink-0 text-xs font-medium text-ufe-blue dark:text-ufe-yellow">Нээх →</span>
          </ListRow>
        ))}
      </ListContainer>
    </>
  );
}
