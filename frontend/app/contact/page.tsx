import { Card } from '@/components/ui/card';

export default function ContactPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-20 text-text-primary">
      <h1 className="font-display text-3xl font-bold">Contact & Support</h1>
      <p className="mt-4 text-text-secondary">
        We&apos;re here to help with your account, billing or product questions.
      </p>
      <Card className="mt-8">
        <p className="text-sm text-text-secondary">Support email</p>
        <a
          href={`mailto:${process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? 'support@finspherevoice.example'}`}
          className="text-lg font-medium text-primary"
        >
          {process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? 'support@finspherevoice.example'}
        </a>
      </Card>
      <Card className="mt-4">
        <p className="text-sm text-text-secondary">Data deletion requests</p>
        <p className="mt-1 text-text-primary">
          You can delete your account at any time from Settings → Delete account once logged in, or
          email us to request deletion directly.
        </p>
      </Card>
    </main>
  );
}
