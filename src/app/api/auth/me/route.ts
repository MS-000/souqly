import { route } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";

export const GET = route(async () => ({ user: await getCurrentUser() }));
