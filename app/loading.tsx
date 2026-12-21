export default function Loading() {
  return (
    <main aria-busy="true">
      <h1>Ops queue</h1>
      <article>
        {[1, 2, 3].map((n) => (
          <div key={n}>
            <div className="placeholder" />
          </div>
        ))}
      </article>
      <div className="panel">
        <section>
          <h2>Requests</h2>
        </section>
        {[1, 2, 3, 4, 5].map((n) => (
          <section key={n}>
            <div className="placeholder" />
          </section>
        ))}
      </div>
    </main>
  );
}
