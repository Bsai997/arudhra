import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { StorefrontBack } from "../layout/storefront-back";
import loginArtwork from "@/app/logo.png";
import "./customer-flow.css";

export function CustomerFlowHeader({ title, backHref, historyBack = false }: {
  title?: string;
  backHref: string;
  historyBack?: boolean;
}) {
  return (
    <header className="flow-header">
      <div className="flow-header-inner">
        {historyBack ? <StorefrontBack fallbackHref={backHref} className="flow-back" /> : (
          <Link href={backHref} replace className="flow-back" aria-label="Back">
            <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5m7 7-7-7 7-7" /></svg>
          </Link>
        )}
        {title && <p>{title}</p>}
      </div>
    </header>
  );
}

export function AuthPresentation({ registration = false, children }: { registration?: boolean; children: ReactNode }) {
  return (
    <main className="flow-auth">
      <div className="flow-auth-grid">
        <section className={registration ? "flow-promotion flow-registration-promotion" : "flow-promotion"} aria-label={registration ? "Arudhra Mobiles" : "Arudhra Mobiles promotion"}>
          <CustomerFlowHeader backHref={registration ? "/login" : "/"} historyBack={!registration} />
          <div className={registration ? "flow-artwork flow-registration-brand" : "flow-artwork"}>
            {registration ? (
              <div className="flow-registration-art">
                <Image src="/promotions/manyphones.png" loading="eager" width={416} height={252} alt="" sizes="(min-width: 960px) 320px, 50vw" />
                <Image src="/promotions/trusted.png" loading="eager" width={414} height={184} alt="Trusted by 93,000+" sizes="(min-width: 960px) 275px, 44vw" />
              </div>
            ) : <>
              <div className="auth-star flow-star" aria-hidden="true" />
              <Image src={loginArtwork} alt="Chala happy ga undandi!" priority />
            </>}
            <p className="flow-wordmark"><Image src="/favicon.ico" width={24} height={24} alt="" /> Arudhra Mobiles</p>
          </div>
        </section>
        <div className="flow-auth-panel"><div className="flow-form-inner">{children}</div></div>
      </div>
    </main>
  );
}

const stages = ["Arudra Store", "DTDC Delivery", "Received DTDC", "Reached Home"];

export function ShippingTimeline({ status, preview = false }: { status?: string; preview?: boolean }) {
  const normalized = status?.toLowerCase();
  const step = normalized === "pending" || normalized === "confirmed" || normalized === "processing" ? 0
    : normalized === "shipped" ? 1 : normalized === "out_for_delivery" ? 2
    : normalized === "delivered" ? 3 : -1;
  return (
    <section className="flow-card">
      <h2>{preview ? "Shipping" : "Order Tracking"}</h2>
      {normalized === "cancelled" || normalized === "canceled" ? <p className="mt-2 text-sm text-red-800">This order was cancelled.</p> : (
        <>
          <ol className="flow-timeline">
            {stages.map((stage, index) => (
              <li key={stage} data-complete={index < step} aria-current={step === index ? "step" : undefined}>
                <span className="flow-step" aria-hidden="true">{index + 1}</span>
                <span>{stage}</span>
                {index < step && <span className="sr-only">Completed</span>}
              </li>
            ))}
          </ol>
          {step < 0 && <p className="mt-3 text-sm text-stone-600">{preview ? "Tracking is available after an order is placed." : "Tracking progress is currently unavailable."}</p>}
        </>
      )}
    </section>
  );
}
