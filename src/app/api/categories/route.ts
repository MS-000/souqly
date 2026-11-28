import { route } from "@/lib/api";
import { listCategories } from "@/server/services/catalog.service";

export const GET = route(async () => ({ items: await listCategories() }));
