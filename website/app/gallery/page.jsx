import PageHero from "@/components/PageHero";

const images = [
  "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1543269865-cbf427effbad?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=900&q=80",
];

export default function GalleryPage() {
  return (
    <>
      <PageHero
        badge="Photo Gallery"
        title="Moments from the field."
        subtitle="Research activities, stakeholder engagements, workshops, field visits, and organizational events."
      />

      <section className="section">
        <div className="container">
          <div className="gallery-grid">
            {images.map((img, i) => (
              <a
                key={img}
                href={img}
                target="_blank"
                rel="noreferrer"
                className={`g-item ${i === 0 ? "gi-1" : ""} reveal`}
                data-delay={i * 60}
                style={{ backgroundImage: `url('${img}')` }}
              />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}