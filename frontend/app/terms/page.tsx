export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-20 text-text-primary">
      <h1 className="font-display text-3xl font-bold">Terms and Conditions</h1>
      <div className="mt-8 space-y-6 text-text-secondary">
        <p>
          FinSphere is a financial record-keeping tool. The AI voice assistant helps you draft
          transactions, but every financial entry requires your explicit confirmation before it is
          saved. FinSphere does not guarantee repayment outcomes or provide formal credit ratings.
        </p>
        <p>
          You are responsible for reviewing all transaction drafts, invoices and agent suggestions
          before approving them. FinSphere maintains an audit trail of all financial mutations and
          agent actions for your review.
        </p>
        <p>
          Use of FinSphere is subject to applicable Indian data protection, consumer and financial
          regulations. This document will be updated as the product and applicable legal
          requirements evolve.
        </p>
      </div>
    </main>
  );
}
