import Dashboard from "./Dashboard";
import { transaction } from "../lib/store";
export const dynamic = "force-dynamic";
export default async function Home() {
  try {
    const initial = await transaction((queue) => queue);
    return <Dashboard initial={initial} />;
  } catch (error) {
    console.error(error);
    return (
      <main>
        <h1>Ops queue</h1>
        <p role="alert">
          Unable to retrieve requests. <a href="/">Retry</a>
        </p>
      </main>
    );
  }
}
