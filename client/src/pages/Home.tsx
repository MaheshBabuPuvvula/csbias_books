import { useHome, useCategories } from '../hooks/queries';
import { Hero } from '../components/home/Hero';
import { FeaturedBooks, Categories, Bestsellers, StoryBand, NewArrivals, WhyUs } from '../components/home/Sections';
import { BookOfTheDay, VirtualShelf, Newsletter } from '../components/home/Feature3D';
import { ApiDown } from '../components/ui/ApiDown';
import { UpscJourney, Awards } from '../components/home/Academy';

export default function Home() {
  const { data, error } = useHome();
  const { data: categories } = useCategories();
  if (error) return <ApiDown error={error as Error} />;
  return (
    <>
      <Hero books={data?.hero} />
      {data ? (
        <>
          <FeaturedBooks books={data.featured} />
          {categories && <Categories categories={categories} />}
          <UpscJourney />
          <Bestsellers books={data.bestsellers} />
          <BookOfTheDay book={data.bookOfTheDay} />
          <StoryBand />
          <VirtualShelf books={data.shelf} />
          <NewArrivals books={data.newArrivals} />
          <WhyUs />
          <Awards />
          <Newsletter />
        </>
      ) : (
        <div className="section grid grid-cols-2 gap-5 py-24 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton h-[420px] rounded-[28px]" />)}
        </div>
      )}
    </>
  );
}
