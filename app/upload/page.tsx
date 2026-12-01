import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth";
import UploadForm from "./upload-form";

async function UploadContent() {
  if (!(await getAuthenticatedUser())) redirect("/login");
  return <main className="app"><UploadForm /></main>;
}
export default function UploadPage() {
  return <Suspense fallback={<main className="app"><p className="muted">Ładowanie…</p></main>}><UploadContent /></Suspense>;
}
