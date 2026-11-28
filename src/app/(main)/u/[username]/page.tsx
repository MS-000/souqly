import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Settings, Store } from "lucide-react";
import { Page } from "@/components/layout/page";
import { Avatar } from "@/components/ui/avatar";
import { buttonClass } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { MessageButton } from "@/components/messages/message-button";
import { FollowButton } from "@/components/social/follow-button";
import { ConnectionsLink } from "@/components/social/connections";
import { PostGrid } from "@/components/social/post-grid";
import { getCurrentUser } from "@/lib/auth/session";
import { getI18n } from "@/i18n/server";
import { listLikedPosts, listSavedPosts, listUserPosts } from "@/server/services/post.service";
import { getProfile } from "@/server/services/user.service";

type Props = { params: Promise<{ username: string }>; searchParams: Promise<{ tab?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [profile, { t }] = await Promise.all([getProfile((await params).username), getI18n()]);
  return { title: profile ? `${profile.displayName} (@${profile.username})` : t("meta.profile") };
}

export default async function ProfilePage({ params, searchParams }: Props) {
  const [{ username }, { tab: rawTab }] = await Promise.all([params, searchParams]);
  const [viewer, { t, f }] = await Promise.all([getCurrentUser(), getI18n()]);
  const profile = await getProfile(username, viewer?.id);
  if (!profile) notFound();

  const tab = rawTab === "liked" ? "liked" : rawTab === "saved" && profile.isSelf ? "saved" : "posts";
  const initial =
    tab === "liked"
      ? await listLikedPosts(profile._id, viewer?.id)
      : tab === "saved"
        ? await listSavedPosts(profile._id)
        : await listUserPosts(profile._id, viewer?.id);

  const base = `/u/${profile.username}`;
  const tabs = [
    { value: "posts", label: t("profile.tabPosts"), href: base, count: profile.postsCount },
    { value: "liked", label: t("profile.tabLiked"), href: `${base}?tab=liked` },
    ...(profile.isSelf ? [{ value: "saved", label: t("profile.tabSaved"), href: `${base}?tab=saved` }] : []),
  ];

  return (
    <Page title={`@${profile.username}`}>
      <section className="flex flex-col items-center gap-5 text-center sm:flex-row sm:items-start sm:text-start">
        <Avatar src={profile.avatar} name={profile.displayName} size={112} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-extrabold tracking-tight">{profile.displayName}</h1>
              <p className="text-sm text-muted" dir="ltr">@{profile.username}</p>
            </div>
            <div className="flex gap-2 sm:ms-auto">
              {profile.isSelf ? (
                <Link href="/settings" className={buttonClass({ variant: "secondary" })}>
                  <Settings className="size-4" /> {t("profile.editProfile")}
                </Link>
              ) : (
                <>
                  <FollowButton userId={profile._id} initialFollowing={profile.isFollowing} refresh />
                  <MessageButton userId={profile._id} />
                </>
              )}
              {profile.shop ? (
                <Link href={`/shops/${profile.shop.slug}`} className={buttonClass({ variant: "outline" })}>
                  <Store className="size-4" /> {t("profile.shop")}
                </Link>
              ) : null}
            </div>
          </div>
          <div className="mt-4 flex justify-center gap-6 text-sm sm:justify-start">
            <span>
              <strong className="tabular">{f.count(profile.postsCount)}</strong> <span className="text-muted">{t("profile.posts")}</span>
            </span>
            <ConnectionsLink userId={profile._id} type="followers" count={profile.followersCount} />
            <ConnectionsLink userId={profile._id} type="following" count={profile.followingCount} />
          </div>
          {profile.bio ? <p dir="auto" className="mt-3 text-sm leading-relaxed whitespace-pre-line">{profile.bio}</p> : null}
        </div>
      </section>

      <Tabs tabs={tabs} value={tab} className="mt-8 mb-4" />
      <PostGrid
        key={tab}
        initial={initial}
        endpoint={`/api/users/${profile._id}/posts?tab=${tab}`}
        emptyTitle={tab === "saved" ? t("profile.emptySaved") : tab === "liked" ? t("profile.emptyLiked") : t("profile.emptyPosts")}
        emptyDescription={profile.isSelf && tab === "posts" ? t("profile.emptyPostsSelf") : undefined}
      />
    </Page>
  );
}
