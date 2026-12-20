"use client";
import { useEffect } from "react";
import { T } from "@/components/lang.tsx";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="page empty" role="alert">
      <h1><T hi="यह पन्ना अभी नहीं खुला" en="This page did not open" /></h1>
      <p><T hi="कुछ देर में दोबारा कोशिश करें। इससे टैग के असली या नकली होने का पता नहीं चलता।" en="Please try again in a moment. This says nothing about whether a tag is genuine." /></p>
      <button className="btn" onClick={() => retry()}><T hi="दोबारा कोशिश करें" en="Try again" /></button>
    </div>
  );
}
