import { Page } from "@/components/layout/page";
import { CreatePostForm } from "@/components/social/create-post-form";
import { PageHeader } from "@/components/ui/misc";
import { requirePageUser } from "@/lib/auth/session";
import { titled } from "@/i18n/metadata";
import { getI18n } from "@/i18n/server";

export const generateMetadata = titled("meta.create");

export default async function CreatePage() {
  const [user, { t }] = await Promise.all([requirePageUser("/create"), getI18n()]);
  return (
    <Page title={t("create.title")} width="lg">
      <PageHeader
        title={t("create.title")}
        description={user.role === "seller" ? t("create.descSeller") : t("create.descUser")}
      />
      <CreatePostForm isSeller={user.role === "seller"} />
    </Page>
  );
}
