import { redirect } from "next/navigation";

export const metadata = { title: "Website content" };

export default function HomeContentPage() {
  redirect("/admin/editor/home");
}
