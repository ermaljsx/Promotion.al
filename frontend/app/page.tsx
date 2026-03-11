import { supabase } from '@/lib/supabase';
import Sidebar from '@/components/Sidebar';
import DealCard from '@/components/DealCard';

// Opt out of static generation to always fetch fresh deals
export const dynamic = 'force-dynamic';

export default async function Home({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  // Extract store filters from search parameters
  const storeFilters = Array.isArray(searchParams.store) 
    ? searchParams.store 
    : (searchParams.store ? [searchParams.store] : []);

  // Fetch all active stores for the sidebar
  const { data: stores } = await supabase
    .from('stores')
    .select('id, name')
    .order('name');

  // Fetch deals, applying store filters if any
  let query = supabase
    .from('deals')
    .select('*')
    .order('created_at', { ascending: false });

  if (storeFilters.length > 0) {
    query = query.in('store_id', storeFilters);
  }

  const { data: deals, error } = await query;

  return (
    <div className="flex flex-col md:flex-row gap-8 md:gap-12 relative">
      <Sidebar stores={stores || []} />
      
      <div className="flex-grow">
        <h2 className="sr-only">Të Gjitha Ofertat</h2>
        
        {error ? (
          <div className="p-8 border-2 border-white/20 text-center">
            <p className="text-gray-400 uppercase tracking-widest text-sm">Gabim në ngarkimin e të dhënave</p>
          </div>
        ) : deals && deals.length > 0 ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {deals.map((deal) => (
              <DealCard
                key={deal.id}
                title={deal.title}
                subtitle={deal.subtitle}
                imageUrl={deal.image_url}
                dealLink={deal.deal_link}
              />
            ))}
          </div>
        ) : (
          <div className="p-16 border-2 border-white/10 text-center flex flex-col items-center justify-center min-h-[50vh]">
            <p className="text-gray-500 uppercase tracking-widest font-bold">Nuk u gjet asnjë ofertë</p>
          </div>
        )}
      </div>
    </div>
  );
}
