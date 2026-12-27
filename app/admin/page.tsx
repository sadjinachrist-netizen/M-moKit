import { redirect } from "next/navigation";

// Les statistiques (CU-18) prendront cette place avec le lot L7.
export default function PageAdmin() {
  redirect("/admin/themes");
}
