import React, { useEffect, useRef, useState } from 'react';
import { fetchListingDetails, isCraigslistListing } from './listingDetails';

export default function ListingDescription({ find, full = false }) {
  const element = useRef(null);
  const original = find.description?.startsWith('Free-stuff listing from Craigslist.') ? null : find.description;
  const [description, setDescription] = useState(original || '');
  const [finished, setFinished] = useState(!!original);
  useEffect(() => {
    setDescription(original || '');
    setFinished(!!original);
    if (original || !isCraigslistListing(find)) { setFinished(true); return; }
    let active = true;
    const load = () => fetchListingDetails(find.url).then(details => {
      if (active) { setDescription(details?.description || ''); setFinished(true); }
    });
    let observer;
    if (!full && 'IntersectionObserver' in window && element.current) {
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); load(); }
      }, { rootMargin: '150px' });
      observer.observe(element.current);
    } else load();
    return () => { active = false; observer?.disconnect(); };
  }, [find.id, find.url, original, full]);

  return <div ref={element} className={full ? 'description-full' : 'description-preview'}>
    {description ? <p>{description}</p> : full ? <p className="description-status">{finished ? 'Description unavailable. Open the original listing for details.' : 'Loading description…'}</p> : null}
  </div>;
}
