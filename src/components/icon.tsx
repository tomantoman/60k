const paths = {
  heart: "M20.8 8.6c0 4.7-8.8 9.9-8.8 9.9S3.2 13.3 3.2 8.6a4.4 4.4 0 0 1 8.8-.8 4.4 4.4 0 0 1 8.8.8Z",
  filter: "M4 6h16M7 12h10m-7 6h4",
  chevron: "m6 9 6 6 6-6",
  sidebar: "M3 5h18v14H3zm6 0v14",
  check: "m5 12 4 4L19 6",
  home: "M3 10.5 12 3l9 7.5M5 9v11h5v-6h4v6h5V9",
  book: "M4 19V5a2 2 0 0 1 2-2h14v18H6a2 2 0 0 1 0-4h14M8 7h8M8 11h5",
  faculty: "m2 9 10-5 10 5-10 5L2 9Zm4 2v6c3 3 9 3 12 0v-6m4-2v7",
  people: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m19 0v-2a4 4 0 0 0-3-4M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm4-4a4 4 0 0 1 0 8",
  inbox: "M4 4h16l2 10v6H2v-6L4 4Zm-2 10h6l2 3h4l2-3h6",
  chat: "M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l1.5-4A8.5 8.5 0 1 1 21 11.5ZM8 11h8m-8 4h5",
  briefcase: "M3 7h18v13H3zM8 7V4h8v3M3 12a24 24 0 0 0 18 0m-9 0v3",
  folders: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm0 4h18",
  shield: "M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Zm-3-10 2 2 4-4",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  external: "M13 5h6v6m0-6-8 8m6 0v6H5V7h6",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "m6 6 12 12M18 6 6 18",
  exit: "M10 4H4v16h6m5-12 4 4-4 4m-6-4h10",
  search: "M16.5 10a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Zm-2 5 5 5",
  star: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-3-5.5 3 1-6.2L3 9.6l6.2-.9L12 3Z",
  grid: "M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z",
  mail: "M3 5h18v14H3zM3 6l9 7 9-7",
  lock: "M5 10h14v11H5zm3 0V7a4 4 0 0 1 8 0v3m-4 5v2",
  news: "M4 5h13v14H6a2 2 0 0 1-2-2V5Zm13 4h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5",
  trophy: "M8 21h8m-4-4v4M7 4h10v5a5 5 0 0 1-10 0V4Zm0 2H4v2a3 3 0 0 0 3 3m10-5h3v2a3 3 0 0 1-3 3",
  pin: "M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 0 1 14 0Zm-5 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
};

export type IconName = keyof typeof paths;

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
