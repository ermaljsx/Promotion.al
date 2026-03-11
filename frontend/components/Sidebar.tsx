'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';

interface Store {
  id: string;
  name: string;
}

interface SidebarProps {
  stores: Store[];
}

export default function Sidebar({ stores }: SidebarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Get currently selected store IDs from URL
  const selectedStores = searchParams.getAll('store');

  const createQueryString = useCallback(
    (name: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      
      // If the value is already in the list, we remove it
      const currentValues = params.getAll(name);
      params.delete(name);
      
      const newValues = currentValues.includes(value) 
        ? currentValues.filter((v) => v !== value)
        : [...currentValues, value];
        
      newValues.forEach(v => params.append(name, v));
      return params.toString();
    },
    [searchParams]
  );

  const handleToggle = (storeId: string) => {
    router.push(`/?${createQueryString('store', storeId)}`);
  };

  return (
    <aside className="w-full md:w-64 flex-shrink-0 md:sticky md:top-8 h-fit mb-8 md:mb-0">
      <h3 className="font-bold text-xl uppercase mb-6 text-white tracking-widest">Dyqanet</h3>
      <div className="space-y-4">
        {stores.map((store) => {
          const isChecked = selectedStores.includes(store.id);
          return (
            <label 
              key={store.id} 
              className="flex items-center space-x-3 cursor-pointer group"
            >
              <div 
                className={`w-5 h-5 flex items-center justify-center border-2 border-white transition-colors ${
                  isChecked ? 'bg-white' : 'bg-transparent group-hover:bg-white/20'
                }`}
              >
                {isChecked && (
                  <svg className="w-3 h-3 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth={4} d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>
              <span className="uppercase text-sm tracking-wide text-white select-none">
                {store.name}
              </span>
            </label>
          );
        })}
      </div>
    </aside>
  );
}
