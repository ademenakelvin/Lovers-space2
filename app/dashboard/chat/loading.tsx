export default function LoadingChat() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-pink-50/80 via-background to-background px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
        <div className="h-44 animate-pulse rounded-3xl border border-pink-100/70 bg-white/70" />
        <div className="h-96 animate-pulse rounded-3xl border border-pink-100/70 bg-white/70" />
      </div>
    </main>
  );
}
