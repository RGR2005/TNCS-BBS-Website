import { redirect } from "next/navigation";

/** The file library moved to /admin/files so its URLs carry no query strings. */
export default function MediaRedirect(): never {
  redirect("/admin/files");
}
