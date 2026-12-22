import { handleBookSearch } from "@/lib/search-route";

export async function GET(request: Request) {
  return handleBookSearch(request);
}
