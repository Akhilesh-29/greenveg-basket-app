import { Star } from 'lucide-react';

const reviews = [
  {
    name: 'Ananya Rao',
    area: 'Indiranagar 2nd Stage',
    quote:
      'The leafy greens and tomatoes are always fresh like we picked them ourselves. Ordering on WhatsApp takes literally 30 seconds!',
  },
  {
    name: 'Ramesh Kulkarni',
    area: 'Domlur',
    quote:
      'Super convenient for my parents. They just send a voice note or text list on WhatsApp and get polite, on-time home delivery.',
  },
  {
    name: 'Meera Nair',
    area: 'HAL 3rd Stage',
    quote:
      'Fair market prices and very clean packing. I love that I can either get home delivery or pick up my packed basket on my way home.',
  },
];

export default function Testimonials() {
  return (
    <section className="bg-[#FAFAF7] py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-heading text-2xl font-bold text-[#143D22] sm:text-3xl">
            Loved by Local Customers
          </h2>
          <p className="mt-2 text-sm text-[#4B5563] sm:text-base">
            Hear from neighbors who shop with GREENVEG BASKET every week.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {reviews.map((review) => (
            <blockquote
              key={review.name}
              className="flex flex-col justify-between rounded-2xl border border-[#1B7F3B]/15 bg-white p-6 shadow-xs"
            >
              <div>
                <div className="flex gap-1 text-[#F59E0B]" aria-label="5 out of 5 stars">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" aria-hidden="true" />
                  ))}
                </div>
                <p className="mt-4 text-sm leading-relaxed text-[#374151]">
                  &ldquo;{review.quote}&rdquo;
                </p>
              </div>
              <footer className="mt-5 border-t border-gray-100 pt-3">
                <p className="font-heading text-sm font-bold text-[#143D22]">{review.name}</p>
                <p className="text-xs text-gray-500">{review.area}</p>
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}
