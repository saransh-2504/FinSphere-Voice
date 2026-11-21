export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-20 text-text-primary">
      <h1 className="font-display text-3xl font-bold">Privacy Policy</h1>
      <div className="mt-8 space-y-6 text-text-secondary">
        <p>
          FinSphere stores your financial records in a private, workspace-isolated database.
          Microphone access is requested only when you activate voice capture, and is never used
          for hidden or ambient recording.
        </p>
        <p>
          You control every permission granted to the FinSphere assistant, including background
          monitoring, messaging and document access. Permissions can be revoked at any time from
          the Agent page.
        </p>
        <p>
          You may export a complete copy of your data or request account deletion at any time from
          Settings. Financial ledger entries you have authored are preserved for audit integrity
          even after account deletion, consistent with standard financial record-keeping
          practices.
        </p>
        <p>
          For questions about this policy, contact{' '}
          <a href="mailto:support@finspherevoice.example" className="text-primary">
            support@finspherevoice.example
          </a>
          .
        </p>
      </div>
    </main>
  );
}
