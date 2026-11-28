import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MobileHeader } from "@/components/layout/mobile-nav";
import { PostDetail } from "@/components/social/post-detail";
import { getCurrentUser } from "@/lib/auth/session";
import { getI18n } from "@/i18n/server";
import { getPost } from "@/server/services/post.service";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [post, { t }] = await Promise.all([getPost((await params).id), getI18n()]);
  return { title: post ? `${post.author.displayName}: ${post.caption.slice(0, 60) || t("post.defaultTitle")}` : t("meta.post") };
}

export default async function PostPage({ params }: Props) {
  const { id } = await params;
  const [user, { t }] = await Promise.all([getCurrentUser(), getI18n()]);
  const post = await getPost(id, user?.id);
  if (!post) notFound();
  return (
    <>
      <MobileHeader title={t("meta.post")} />
      <PostDetail post={post} />
    </>
  );
}
