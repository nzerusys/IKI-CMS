import PageHero from "@/components/PageHero";

const pubs = [
  { type: "Policy Brief", title: "Early Grade Reading in Malawi: Evidence from the National Reading Program", meta: "IKI & Abt Associates • 2020" },
  { type: "Research Report", title: "Impact Evaluation of Incentivized Voluntary Medical Male Circumcision", meta: "World Bank / National AIDS Commission • 2016" },
  { type: "Working Paper", title: "Building Local Research Capacity: Lessons from Malawi's Field Teams", meta: "IKI Working Paper Series • 2024" },
  { type: "Journal Article", title: "ICT to Improve Health Services for Mothers & Children in Malawi", meta: "Concern / University Partner • 2013" },
  { type: "Policy Brief", title: "BEFIT: Innovation & Technology in Education Foundations", meta: "World Bank • 2024" },
  { type: "Research Report", title: "Malawi Technical Vocational Skills Training Impact Evaluation", meta: "World Bank • 2011" },
];

export default function PublicationsPage() {
  return (
    <>
      <PageHero
        badge="Publications & Resources"
        title="A library of evidence, ready to download."
        subtitle="Research reports, policy briefs, journal articles, and working papers produced by IKI and partners."
      />

      <section className="section">
        <div className="container">
          <div className="pub-list">
            {pubs.map((p, i) => (
              <a key={p.title} href="#" className="pub-item reveal" data-delay={i * 50}>
                <div className="pub-type">{p.type}</div>
                <div className="pub-main">
                  <h6>{p.title}</h6>
                  <small>{p.meta}</small>
                </div>
                <div className="pub-action"><i className="bi bi-download"></i></div>
              </a>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}