import React, { useEffect, useRef, useState } from 'react';
import FindArt from './FindArt';
import { fetchListingDetails, isCraigslistListing } from './listingDetails';

export default function ListingArt({ find, type }) {
  const container = useRef(null);
  const [remoteImage, setRemoteImage] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setRemoteImage(null);
    setFailed(false);
    if (find.image || !isCraigslistListing(find)) return;
    let active = true;
    const load = () => {
      fetchListingDetails(find.url).then(data => { if (active && data?.image) setRemoteImage(data.image); });
    };
    let observer;
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); load(); }
      }, { rootMargin: '150px' });
      if (container.current) observer.observe(container.current);
    } else load();
    return () => { active = false; observer?.disconnect(); };
  }, [find.id, find.url, find.image]);
  const image = find.image || remoteImage;
  return <div className="listing-art" ref={container}>
    {image && !failed
      ? <img className="listing-image" src={image} alt={find.name} loading="lazy" onError={() => setFailed(true)}/>
      : <><FindArt type={type || 'box'}/>{find.url && <span className="art-placeholder-label">Illustration</span>}</>}
  </div>;
}
