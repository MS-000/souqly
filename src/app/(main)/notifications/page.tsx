import { Page } from "@/components/layout/page";
import { NotificationList } from "@/components/social/notification-list";
import { requirePageUser } from "@/lib/auth/session";
import { listNotifications } from "@/server/services/notification.service";
import { titled } from "@/i18n/metadata";
import { getI18n } from "@/i18n/server";

export const generateMetadata = titled("meta.notifications");

export default async function NotificationsPage() {
  const user = await requirePageUser("/notifications");
  const [initial, { t }] = await Promise.all([listNotifications(user.id), getI18n()]);
  return (
    <Page title={t("notifications.title")} width="md">
      <NotificationList initial={initial} />
    </Page>
  );
}
