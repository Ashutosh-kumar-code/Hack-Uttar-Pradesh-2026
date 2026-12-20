import type { Metadata } from "next";
import { MyWork } from "@/components/MyWork.tsx";
import { T } from "@/components/lang.tsx";

export const metadata: Metadata = { title: "मेरा सामान" };
export default function Page() {
  return <div className="page"><h1><T hi="मेरा सामान" en="My work" /></h1><MyWork /></div>;
}
