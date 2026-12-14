import { redirect } from "next/navigation";

export default function CoverageRedirect() {
  redirect("/about#markets");
}
