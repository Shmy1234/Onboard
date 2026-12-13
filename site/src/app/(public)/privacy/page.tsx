import { Prose } from "@/components/shell/Prose";

export const metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <Prose title="Privacy" intro="What Onboard stores about you, and what it does not.">
      <section><h2>What we store</h2><ul><li>Your name, email address and a hashed password, or the profile your GitHub or Google sign-in returns.</li><li>Your library: folders, saved runs, stars and names you choose.</li><li>A daily count of copilot questions per account and per IP address, used only to enforce limits.</li><li>Sign-in sessions, and the desktop sign-in tokens you approve.</li></ul></section>
      <section><h2>What we do not do</h2><ul><li>No analytics, advertising or tracking scripts.</li><li>No upload of your local repositories. The desktop app answers locally and sends a run only when you press Push to Library.</li></ul></section>
      <section><h2>The guest account</h2><p>The guest workspace is shared and read-only. It is reset every night.</p></section>
      <section><h2>Deleting your data</h2><p>Open an issue on the repository and your account and library will be removed.</p></section>
    </Prose>
  );
}
