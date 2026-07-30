import LoginForm from "@/components/LoginForm";

export default function Home() {
  return (
    <main className="min-h-screen bg-[var(--color-navy-900)] md:bg-[var(--color-clean-white)] w-full flex">
      <LoginForm />
    </main>
  );
}
