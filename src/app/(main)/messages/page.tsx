import { MessageCircle } from "lucide-react";
import { EmptyState } from "@/components/ui/misc";
import { titled } from "@/i18n/metadata";
import { getI18n } from "@/i18n/server";

export const generateMetadata = titled("meta.messages");

export default async function MessagesPage() {
  const { t } = await getI18n();
  return (
    <section className="hidden items-center justify-center md:flex">
      <EmptyState
        icon={<MessageCircle className="size-6" />}
        title={t("messages.selectTitle")}
        description={t("messages.selectDesc")}
      />
    </section>
  );
}
