import { handleIsbnLookup } from "@/lib/search-route";

export async function GET(request: Request) {
  return handleIsbnLookup(request);
}
