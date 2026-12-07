import { Suspense } from "react";
import { ForumPostView } from "./post-view";

// Rendered per request (post IDs are created at runtime); the layout reads the URL, so opt out of the static shell.
export const instant = false;

export default function ForumPostPage({ params }: PageProps<"/forum/[postId]">) {
  return (
    <Suspense fallback={<p role="status">Ачааллаж байна…</p>}>
      {params.then(({ postId }) => <ForumPostView postId={postId} />)}
    </Suspense>
  );
}
