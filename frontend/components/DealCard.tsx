import Image from 'next/image';

interface DealCardProps {
  title: string;
  subtitle?: string | null;
  imageUrl: string;
  dealLink: string;
}

export default function DealCard({ title, subtitle, imageUrl, dealLink }: DealCardProps) {
  return (
    <article className="flex flex-col group h-full">
      {/* Image container: no borders, tight layout */}
      <div className="relative w-full aspect-square bg-white mb-4">
        <Image 
          src={imageUrl} 
          alt={subtitle || title}
          fill
          className="object-cover"
          unoptimized
        />
      </div>
      
      {/* Content wrapper: high contrast minimal typography */}
      <div className="flex flex-col flex-grow">
        <h2 className="font-bold text-lg uppercase tracking-tight text-white">{title}</h2>
        {subtitle && (
          <p className="text-sm text-gray-400 mt-1 line-clamp-2">
            {subtitle}
          </p>
        )}
      </div>

      {/* Button: high contrast, zero border radius for brutalist/streetwear look */}
      <div className="mt-4">
        <a 
          href={dealLink}
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full bg-white text-black font-bold uppercase py-3 text-center transition-transform hover:-translate-y-1 active:translate-y-0"
        >
          Shiko
        </a>
      </div>
    </article>
  );
}
