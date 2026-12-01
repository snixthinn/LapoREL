import { route, ok } from "@/lib/api";
import { listProvinces } from "@/lib/services/regions";

export const GET = route(async () => ok(await listProvinces()));
