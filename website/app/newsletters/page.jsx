import PageHero from "@/components/PageHero";

const editions = [
  { cls: "nl-red", issue: "Issue 12", title: "2025 Annual Review", tag: "Current Edition", body: "Highlights from the year, new research, field stories, and partner updates." },
  { cls: "nl-blue", issue: "Issue 11", title: "2024 Mid-Year Update", tag: "Previous Edition", body: "Progress on BEFIT, capacity building, and nationwide fieldwork." },
  { cls: "nl-green", issue: "Issue 10", title: "2023 Year in Review", tag: "Archive Edition", body: "Reflecting on a decade of research, partnerships, and impact in Malawi." },
];

export default function NewslettersPage() {
  return (
    <>
      <PageHero
        badge="Newsletters"
        title="Stay close to the work."
        subtitle="Read or download previous and current editions of the IKI newsletter."
      />

      <section className="section">
        <div className="container">
          <div className="row g-4">
            {editions.map((e, i) => (
              <div key={e.issue} className="col-md-4 reveal" data-delay={i * 100}>
                <div className="newsletter-card">
                  <div className={`nl-cover ${e.cls}`}>
                    <span className="nl-issue">{e.issue}</span>
                    <h5>{e.title}</h5>
                  </div>
                  <div className="nl-body">
                    <h6>{e.tag}</h6>
                    <p>{e.body}</p>
                    <a href="#" className="btn btn-brand btn-sm-pill w-100">
                      Download PDF <i className="bi bi-download ms-1"></i>
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}