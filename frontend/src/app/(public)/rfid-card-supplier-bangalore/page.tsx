import LocalLandingPage, { localPageMetadata } from "@/components/seo/LocalLandingPage";
import { getLocalPage } from "@/lib/localPages";

const page = getLocalPage("rfid-card-supplier-bangalore");

export const metadata = localPageMetadata(page);

export default function Page() {
  return <LocalLandingPage page={page} />;
}
