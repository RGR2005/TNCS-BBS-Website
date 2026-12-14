import { redirect } from "next/navigation";

export default function ProcessRedirect() {
  redirect("/about#how-we-work");
}
