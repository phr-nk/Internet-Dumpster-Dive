import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider, createTheme, CssBaseline, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Select, MenuItem, FormControl, Snackbar, Autocomplete } from '@mui/material';
import { Icon } from './icons';
import ListingArt from './ListingArt';
import ListingDescription from './ListingDescription';
import { randomHuntLocation } from './usLocations';
import { apiUrl, assetUrl, requestLocations, staticHost } from './runtime';
import './styles.css';

const theme = createTheme({
  palette: { primary: { main: '#254333', contrastText: '#fff' }, background: { default: '#f7f6ef', paper: '#fffef8' } },
  typography: { fontFamily: 'Arial, Helvetica, sans-serif', button: { textTransform: 'none', fontWeight: 700 } },
  shape: { borderRadius: 12 },
  components: { MuiButton: { styleOverrides: { root: { textTransform: 'none' } } } },
});

const finds = [
  { id: 1, name: 'Vintage lounge chair', type: 'chair', source: 'Facebook', distance: 1.2, time: '2 hours ago', age: 2, points: 30, description: 'A retro-style lounge chair with warm rust upholstery and wooden legs. A little wear adds character.' },
  { id: 2, name: 'Adjustable desk lamp', type: 'lamp', source: 'Craigslist', distance: 2.4, time: '4 hours ago', age: 4, points: 20, description: 'A brass-toned adjustable task lamp for a desk or reading nook.' },
  { id: 3, name: 'Wooden bookshelf', type: 'shelf', source: 'Facebook', distance: 3.1, time: '6 hours ago', age: 6, points: 25, description: 'A compact wooden bookshelf with two shelves and a natural finish.' },
  { id: 4, name: 'City commuter bike', type: 'bike', source: 'Craigslist', distance: 4.5, time: '8 hours ago', age: 8, points: 40, description: 'A classic commuter bicycle. Check its condition and sizing with the seller.' },
  { id: 5, name: 'Potted houseplant', type: 'plant', source: 'Other', distance: 5.2, time: '12 hours ago', age: 12, points: 15, description: 'A leafy houseplant in a terracotta pot, ready for a new home.' },
  { id: 6, name: 'Vintage bookshelf speaker', type: 'speaker', source: 'eBay', distance: 7.8, time: '1 day ago', age: 24, points: 35, description: 'A wood-finish vintage speaker. Confirm operation and local pickup with the seller.' },
];
const sources = ['All sources', 'Facebook', 'Craigslist', 'eBay', 'Other'];
const initialLocation = { label: 'Chicago, IL', city: 'Chicago', postalCode: '60601' };
const cityZips = { portland: '97201', seattle: '98101', 'new york': '10001', 'los angeles': '90001', chicago: '60601', austin: '78701', denver: '80202', boston: '02108', 'san francisco': '94102' };
const readStore = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };

function illustrationType(name) {
  const text = name.toLowerCase();
  if (/chair|couch|sofa|seat/.test(text)) return 'chair';
  if (/lamp|light/.test(text)) return 'lamp';
  if (/shelf|shelves|bookcase|table|desk|cabinet|furniture/.test(text)) return 'shelf';
  if (/bike|bicycle/.test(text)) return 'bike';
  if (/plant|flower|potting/.test(text)) return 'plant';
  if (/speaker|audio|stereo/.test(text)) return 'speaker';
  return 'box';
}
function marketplaceUrl(source, location, query = 'free') {
  const term = encodeURIComponent(`${query} ${location.city}`);
  const city = location.city.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (source === 'Facebook') return `https://www.facebook.com/marketplace/search/?query=${term}`;
  if (source === 'Craigslist') {
    if (/^\d{5}$/.test(location.postalCode || '')) {
      const params = new URLSearchParams({ postal: location.postalCode, search_distance: '10', cat: 'zip' });
      return 'https://www.craigslist.org/search/zip?' + params;
    }
    const known = { portland: 'portland', seattle: 'seattle', 'newyork': 'newyork', 'sanfrancisco': 'sfbay', 'losangeles': 'losangeles', austin: 'austin', chicago: 'chicago', denver: 'denver', boston: 'boston' };
    return known[city] ? `https://${known[city]}.craigslist.org/search/zip?query=${encodeURIComponent(query)}` : `https://www.craigslist.org/search/zip?query=${term}`;
  }
  if (source === 'eBay') return `https://www.ebay.com/sch/i.html?_nkw=${term}&_sop=12`;
  return `https://www.google.com/search?q=${encodeURIComponent(`${query} free local pickup ${location.city}`)}`;
}

function App() {
  const [location, setLocation] = useState(() => {
    const stored = readStore('idd-location', initialLocation);
    if (!localStorage.getItem('idd-chicago-default-v1') && stored.label === 'Portland, OR') return initialLocation;
    const city = stored.city || stored.label?.split(',')[0]?.trim() || initialLocation.city;
    const postalCode = stored.postalCode || stored.label?.match(/\b\d{5}\b/)?.[0] || cityZips[city.toLowerCase()] || '';
    return { ...stored, city, postalCode };
  });
  const [saved, setSaved] = useState(() => readStore('idd-saved', []));
  const [claimed, setClaimed] = useState(() => readStore('idd-claimed', []));
  const [radius, setRadius] = useState(() => readStore('idd-radius', 10));
  const [view, setView] = useState('explore');
  const [source, setSource] = useState('All sources');
  const [sort, setSort] = useState('source');
  const [locationOpen, setLocationOpen] = useState(false);
  const [locationInput, setLocationInput] = useState('');
  const [chosenLocation, setChosenLocation] = useState(null);
  const [locationOptions, setLocationOptions] = useState([]);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [locating, setLocating] = useState(false);
  const [selected, setSelected] = useState(null);
  const [randomMode, setRandomMode] = useState(false);
  const [lastRandomId, setLastRandomId] = useState(null);
  const [notice, setNotice] = useState('');
  const [liveFinds, setLiveFinds] = useState([]);
  const [archive, setArchive] = useState(() => readStore('idd-live-archive', []));
  const [feedStatus, setFeedStatus] = useState('loading');
  const [cachedAt, setCachedAt] = useState(null);
  const [showDemo, setShowDemo] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [limit, setLimit] = useState(12);

  useEffect(() => {
    if (!locationOpen || chosenLocation || locationInput.trim().length < 2) {
      setLocationOptions([]); setLocationLoading(false); return;
    }
    const controller = new AbortController();
    setLocationLoading(true);
    const timer = window.setTimeout(() => {
      requestLocations(locationInput.trim(), '', controller.signal)
        .then(items => { if (!controller.signal.aborted) setLocationOptions(items); })
        .catch(() => { if (!controller.signal.aborted) setLocationOptions([]); })
        .finally(() => { if (!controller.signal.aborted) setLocationLoading(false); });
    }, 300);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [locationOpen, locationInput, chosenLocation]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ city: location.city, postalCode: location.postalCode || '', radius: String(radius) });
    setLiveFinds([]);
    setFeedStatus('loading');
    setCachedAt(null);
    async function loadFinds() {
      let data;
      try {
        if (staticHost) {
          const indexResponse = await fetch(assetUrl('listing-cache/index.json'), { signal: controller.signal });
          const index = indexResponse.ok ? await indexResponse.json() : [];
          const entry = index.filter(item => item.postalCode === location.postalCode && item.radius <= radius)
            .sort((a, b) => b.radius - a.radius)[0];
          if (!entry) { data = { items: [], configured: true }; }
          else {
            const response = await fetch(assetUrl('listing-cache/' + entry.postalCode + '-' + entry.radius + '.json'), { signal: controller.signal });
            if (!response.ok) throw new Error('Snapshot unavailable');
            const snapshot = await response.json();
            data = { items: snapshot.items, cachedAt: snapshot.fetchedAt };
          }
        } else {
        const response = await fetch(apiUrl('/api/finds?' + params), { signal: controller.signal });
        if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) throw new Error('Listing server unavailable');
        data = await response.json();
        }
      } catch (error) {
        if (error.name === 'AbortError') throw error;
        // Static hosting can still show a dated cache for a matching ZIP.
        for (const savedRadius of [50, 25, 10, 5, 3]) {
          if (!/^\d{5}$/.test(location.postalCode || '') || savedRadius > radius) continue;
          try {
            const response = await fetch(assetUrl('listing-cache/' + location.postalCode + '-' + savedRadius + '.json'), { signal: controller.signal });
            if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) continue;
            const snapshot = await response.json();
            if (Array.isArray(snapshot.items)) { data = { items: snapshot.items, cachedAt: snapshot.fetchedAt }; break; }
          } catch (cacheError) { if (cacheError.name === 'AbortError') throw cacheError; }
        }
        if (!data) throw error;
      }
      if (controller.signal.aborted) return;
        const items = Array.isArray(data.items) ? data.items : [];
        setLiveFinds(items);
        setCachedAt(data.cachedAt || null);
        setFeedStatus(items.length ? data.cachedAt ? 'cached' : 'live' : data.unavailable ? 'unavailable' : data.configured ? 'empty' : 'demo');
    }
    loadFinds()
      .catch(error => { if (error.name !== 'AbortError') setFeedStatus('unavailable'); });
    return () => controller.abort();
  }, [location, radius, refreshKey]);

  useEffect(() => { localStorage.setItem('idd-location', JSON.stringify(location)); localStorage.setItem('idd-chicago-default-v1', '1'); }, [location]);
  useEffect(() => { localStorage.setItem('idd-saved', JSON.stringify(saved)); }, [saved]);
  useEffect(() => { localStorage.setItem('idd-claimed', JSON.stringify(claimed)); }, [claimed]);
  useEffect(() => { localStorage.setItem('idd-radius', JSON.stringify(radius)); }, [radius]);
  useEffect(() => { localStorage.setItem('idd-live-archive', JSON.stringify(archive)); }, [archive]);

  const allFinds = useMemo(() => [...new Map([...finds, ...archive, ...liveFinds].map(item => [item.id, item])).values()], [archive, liveFinds]);
  const points = saved.length * 10 + claimed.reduce((total, id) => total + (allFinds.find(f => f.id === id)?.points || 0), 0);
  const level = points >= 100 ? 'Seasoned Diver' : 'Rookie Diver';
  const demoMode = showDemo;
  const visible = useMemo(() => {
    const pool = view === 'saved' ? allFinds.filter(f => saved.includes(f.id)) : demoMode ? finds : liveFinds;
    return pool.filter(f => (view === 'saved' || f.distance == null || f.distance <= radius) && (source === 'All sources' || f.source === source))
      .sort((a,b) => sort === 'newest' ? a.age - b.age : sort === 'points' ? b.points - a.points : sort === 'nearest' ? (a.distance ?? Infinity) - (b.distance ?? Infinity) : 0);
  }, [radius, view, saved, source, sort, allFinds, demoMode, liveFinds]);
  function pickRandomFind() {
    if (!visible.length) return;
    const candidates = visible.length > 1 ? visible.filter(f => f.id !== lastRandomId) : visible;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    setLastRandomId(pick.id);
    setRandomMode(true);
    setSelected(pick);
  }
  function archiveFind(id) {
    const item = liveFinds.find(f => f.id === id);
    if (item) setArchive(old => [...old.filter(f => f.id !== id), item]);
  }
  function toggleSave(id) {
    const exists = saved.includes(id);
    if (!exists) archiveFind(id);
    setSaved(old => exists ? old.filter(x => x !== id) : [...old, id]);
    setNotice(exists ? 'Removed from saved finds' : 'Find saved! +10 points');
  }
  function toggleClaim(id) {
    const exists = claimed.includes(id);
    if (!exists) archiveFind(id);
    setClaimed(old => exists ? old.filter(x => x !== id) : [...old, id]);
    setNotice(exists ? 'Claim removed' : 'Find claimed! Points added');
  }
  function changeView(next) { setView(next); setSource('All sources'); setLimit(12); document.getElementById('finds')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  function openLocation() {
    setLocationInput(location.label);
    setChosenLocation(location);
    setLocationError('');
    setLocationOpen(true);
  }
  function pickRandomLocation() {
    const next = randomHuntLocation(location);
    setLocation(next);
    setLocationOpen(false);
    setSource('All sources');
    setShowDemo(false);
    setView('explore');
    setLimit(12);
    setNotice('Hunting in ' + next.label);
    document.getElementById('finds')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  async function setManualLocation(event) {
    event.preventDefault();
    const label = locationInput.trim();
    if (!label) return;
    let match = chosenLocation;
    if (!match) {
      let options = locationOptions;
      if (!options.length || locationLoading) {
        try {
          options = await requestLocations(label);
        } catch { options = []; }
      }
      const normalized = label.toLowerCase();
      const exact = options.filter(option => option.label.toLowerCase() === normalized || option.postalCode === label || option.city.toLowerCase() === normalized);
      if (exact.length === 1) match = exact[0];
      else if (/^\d{5}$/.test(label)) match = { label, city: label, postalCode: label };
      else if (cityZips[normalized]) match = { label, city: label, postalCode: cityZips[normalized] };
      else { setLocationOptions(options); setLocationError('Choose a matching location or enter a five-digit ZIP code.'); return; }
    }
    if (!match.postalCode && match.city && match.state) {
      try {
        const resolved = (await requestLocations(match.city, match.state))[0];
        if (resolved) match = resolved;
      } catch { /* Show the ZIP prompt below if lookup failed. */ }
    }
    if (!match.postalCode) { setLocationError('Enter a ZIP code for this city to load nearby listings.'); return; }
    setLocation(match);
    setLocationOpen(false); setNotice('Location updated');
  }
  function detectLocation() {
    if (!navigator.geolocation) { setNotice('Location detection is unavailable. Enter a city instead.'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(async position => {
      try {
        const { latitude, longitude } = position.coords;
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10`);
        if (!response.ok) throw new Error('Location lookup failed');
        const data = await response.json();
        const city = data.address?.city || data.address?.town || data.address?.village || data.address?.county;
        if (!city) throw new Error('City unavailable');
        const region = data.address?.['ISO3166-2-lvl4']?.split('-')[1] || data.address?.state;
        setLocation({ city, label: region ? `${city}, ${region}` : city, postalCode: data.address?.postcode || '' });
        setLocationOpen(false); setNotice('Location updated');
      } catch { setNotice('Could not look up your city. Enter it manually.'); }
      finally { setLocating(false); }
    }, () => { setLocating(false); setNotice('Location access unavailable. Enter a city instead.'); }, { timeout: 10000 });
  }

  return <ThemeProvider theme={theme}><CssBaseline/>
    <header className="topbar">
      <div className="topbar-inner">
        <a className="brand" href="#" onClick={e => { e.preventDefault(); setView('explore'); setSource('All sources'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
          <span className="brand-mark"><Icon name="trash" size={27}/></span>
          <span>Internet<br/><strong>Dumpster Dive</strong></span>
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          <button className={view === 'explore' ? 'active' : ''} onClick={() => changeView('explore')}><Icon name="compass" size={19}/> Explore</button>
          <button className={view === 'saved' ? 'active' : ''} onClick={() => changeView('saved')}><Icon name="bookmark" size={18}/> Saved finds <span className="nav-count">{saved.length}</span></button>
        </nav>
        <div className="header-location-actions">
          <Button className="location-button" variant="outlined" onClick={openLocation} startIcon={<Icon name="pin" size={19}/>} endIcon={<Icon name="chevron" size={16}/>}>{location.label}</Button>
          <Button className="random-location-button" variant="contained" onClick={pickRandomLocation} startIcon={<Icon name="dice" size={19}/>}>Random location</Button>
        </div>
      </div>
    </header>

    <main className="page">
      <section className="hero">
        <div className="hero-copy">
          <div className="hero-kicker"><Icon name="sparkle" size={15}/> LOCAL TREASURE HUNT</div>
          <h1>Finders keepers<span>.</span></h1>
          <p>Discover free treasures near you. Save your favorite finds, claim loot, and level up your dive.</p>
          <Button className="hero-button" variant="contained" onClick={() => changeView('explore')} endIcon={<Icon name="arrow" size={19}/>}>Explore nearby</Button>
        </div>
        <div className="hero-art"><img src={assetUrl('hero-dumpster.svg')} alt="Illustrated dumpster full of a chair, lamp, and box"/></div>
        <span className="hero-index">DIVE / 001</span>
      </section>

      <div className="content-layout">
        <section className="results" id="finds">
          <div className="section-heading">
            <div><div className="title-line"><h2>{view === 'saved' ? 'Saved finds' : 'Nearby finds'}</h2><span className="count-pill">{visible.length} finds</span></div>
              <p>{view === 'saved' ? 'Your collection of saved treasures.' : <>Free finds around <strong>{location.label}</strong> {demoMode ? <span className="demo-label">Demo data</span> : feedStatus === 'live' ? <span className="demo-label">Live listings</span> : feedStatus === 'cached' && <span className="demo-label">Cached listings</span>}</>}</p>
            </div>
            <div className="result-actions">
            <Button className="random-button" variant="contained" onClick={pickRandomFind} disabled={!visible.length} startIcon={<Icon name="dice" size={19}/>}>Surprise me</Button>
            <FormControl className="sort-control" size="small">
              <Select value={sort} onChange={e => setSort(e.target.value)} inputProps={{ 'aria-label': 'Sort finds' }} startAdornment={<Icon name="sliders" size={17} style={{ marginRight: 8 }}/>} >
                <MenuItem value="source">Source order</MenuItem><MenuItem value="nearest">Nearest first</MenuItem><MenuItem value="newest">Newest first</MenuItem><MenuItem value="points">Most points</MenuItem>
              </Select>
            </FormControl>
            </div>
          </div>
          {view === 'explore' && !demoMode && feedStatus === 'cached' && <div className="feed-message" role="status">Live listings could not be reached. Showing results saved {new Date(cachedAt).toLocaleString()}. Availability may have changed.</div>}
          {view === 'explore' && !demoMode && feedStatus === 'unavailable' && <div className="feed-message" role="status">The listing server or source could not be reached. Check your connection or <a href={marketplaceUrl('Craigslist', location)} target="_blank" rel="noreferrer">open Craigslist directly</a>.</div>}
          {view === 'explore' && !demoMode && staticHost && feedStatus === 'empty' && <div className="feed-message" role="status">No saved snapshot for this area. <a href={marketplaceUrl('Craigslist', location)} target="_blank" rel="noreferrer">Search Craigslist directly</a>.</div>}
          <div className="filters" aria-label="Filter by marketplace">
            {sources.map(s => <button key={s} className={source === s ? 'selected' : ''} onClick={() => { setSource(s); setLimit(12); }}>{s === 'All sources' && <Icon name="sliders" size={15}/>} {s}</button>)}
            {view === 'explore' && <button onClick={() => { setShowDemo(false); setRefreshKey(k => k + 1); }} disabled={feedStatus === 'loading'}>{feedStatus === 'loading' ? 'Loading…' : 'Refresh'}</button>}
          </div>
          <div className="cards">
            {visible.slice(0, limit).map(f => <article className="find-card" key={f.id}>
              <div className="art-wrap"><ListingArt find={f} type={f.type || illustrationType(f.name)}/>
                <span className="free-tag">FREE</span>
                <button className={'save-button ' + (saved.includes(f.id) ? 'is-saved' : '')} aria-label={saved.includes(f.id) ? `Remove ${f.name} from saved` : `Save ${f.name}`} onClick={() => toggleSave(f.id)}><Icon name="bookmark" size={19} filled={saved.includes(f.id)}/></button>
              </div>
              <div className="card-body">
                <div className="source-row"><span className={'source-dot ' + f.source.toLowerCase()}/>{f.source}<span className="source-separator">·</span><span>{f.time}</span></div>
                <button className="card-title" onClick={() => { setRandomMode(false); setSelected(f); }}>{f.name}</button>
                <ListingDescription find={f}/>
                <div className="card-bottom"><span><Icon name="pin" size={15}/> {f.distance == null ? f.locationName || 'Local pickup' : f.distance.toFixed(1) + ' mi'}</span><span className="points-tag"><Icon name="bolt" size={14}/> +{f.points} XP</span></div>
              </div>
            </article>)}
          </div>
          {visible.length > limit && <Button className="load-more" onClick={() => setLimit(n => n + 12)}>Load more finds</Button>}
          {visible.length === 0 && <div className="empty-state"><Icon name="bookmark" size={25}/><h3>{feedStatus === 'loading' && view === 'explore' ? 'Looking for nearby finds…' : 'No finds here yet'}</h3>
            <p>{view === 'saved' ? 'Save a find to add it to your collection.' : !location.postalCode ? 'Enter a US ZIP code to load nearby Craigslist listings.' : feedStatus === 'unavailable' ? 'The live source is currently unavailable. Try refreshing or opening the marketplace search.' : 'Try another source or increase your search radius.'}</p>
            <Button onClick={() => { setView('explore'); setSource('All sources'); setRadius(10); setShowDemo(false); setRefreshKey(k => k + 1); }}>Show all live finds</Button>
            {view === 'explore' && feedStatus === 'unavailable' && location.postalCode !== '60601' && <Button onClick={() => { setLocation(initialLocation); setRadius(10); setSource('All sources'); setShowDemo(false); }}>View cached Chicago finds</Button>}
            {view === 'explore' && <Button onClick={() => { setShowDemo(true); setSource('All sources'); }}>Preview demo</Button>}
          </div>}
          {view !== 'saved' && demoMode && <p className="sample-note">Illustrated sample finds for gameplay. <button className="text-link" onClick={() => setShowDemo(false)}>Return to live finds</button></p>}
        </section>

        <aside className="sidebar">
          <section className="side-panel profile-panel">
            <div className="panel-heading"><span className="panel-icon"><Icon name="trophy" size={20}/></span><h3>Diver profile</h3></div>
            <div className="rank-row"><div className="rank-badge"><Icon name="trash" size={25}/></div><div><span className="eyebrow">CURRENT RANK</span><strong>{level}</strong></div></div>
            <div className="progress-label"><strong>{points} XP</strong><span>{points >= 100 ? 'Level 2' : '100 XP'}</span></div>
            <div className="progress-track"><div style={{ width: `${Math.min(points, 100)}%` }}/></div>
            <p className="panel-hint">Save finds to earn 10 XP. Claim a find for bonus XP.</p>
          </section>
          <section className="side-panel settings-panel">
            <div className="panel-heading"><span className="panel-icon"><Icon name="sliders" size={19}/></span><h3>Hunt settings</h3></div>
            <div className="setting-label">Search radius</div>
            <FormControl fullWidth size="small">
              <Select value={radius} onChange={e => setRadius(Number(e.target.value))} inputProps={{ 'aria-label': 'Search radius' }}>
                {[3, 5, 10, 25, 50].map(n => <MenuItem key={n} value={n}>{n} miles</MenuItem>)}
              </Select>
            </FormControl>
            <div className="setting-label location-label">Hunt location</div>
            <button className="side-location" onClick={openLocation}><Icon name="pin" size={16}/><span>{location.label}</span><span className="edit-label">Edit</span></button>
          </section>
          <section className="side-panel markets-panel">
            <div className="panel-heading"><span className="panel-icon"><Icon name="external" size={18}/></span><h3>Explore sources</h3></div>
            <p className="panel-hint">Search real listings near your location.</p>
            <div className="market-links">{sources.slice(1).map(s => <a href={marketplaceUrl(s, location)} target="_blank" rel="noreferrer" key={s}><span><i className={'source-dot ' + s.toLowerCase()}/>{s === 'Other' ? 'Web search' : s}</span><Icon name="external" size={15}/></a>)}</div>
          </section>
        </aside>
      </div>
    </main>
    <Dialog open={locationOpen} onClose={() => setLocationOpen(false)} fullWidth maxWidth="xs">
      <form onSubmit={setManualLocation}>
        <DialogTitle>Set your hunt location</DialogTitle>
        <DialogContent><p className="dialog-copy">Type a US city or ZIP code and choose a suggestion. Location detection shares your coordinates with OpenStreetMap to find your city and postal code.</p>
          <Autocomplete freeSolo options={locationOptions} value={chosenLocation} inputValue={locationInput} loading={locationLoading}
            filterOptions={options => options} getOptionLabel={option => typeof option === 'string' ? option : option.label}
            isOptionEqualToValue={(option, value) => option.label === value.label}
            onInputChange={(_, value, reason) => {
              if (reason === 'input' || reason === 'clear') { setLocationInput(value); setChosenLocation(null); setLocationError(''); }
            }}
            onChange={(_, value) => {
              if (value && typeof value !== 'string') { setChosenLocation(value); setLocationInput(value.label); setLocationError(''); }
            }}
            noOptionsText="No matching locations"
            renderInput={params => <TextField {...params} autoFocus label="City or ZIP code" size="small" error={!!locationError} helperText={locationError || 'City and ZIP fill in from the selected result.'}/>}
          />
          <Button className="detect-button" onClick={detectLocation} disabled={locating} startIcon={<Icon name="crosshair" size={18}/>}>{locating ? 'Locating…' : 'Use my location'}</Button>
        </DialogContent>
        <DialogActions><Button onClick={pickRandomLocation} startIcon={<Icon name="globe" size={17}/>}>Random location</Button><Button onClick={() => setLocationOpen(false)}>Cancel</Button><Button type="submit" variant="contained">Save location</Button></DialogActions>
      </form>
    </Dialog>
    <Dialog open={!!selected} onClose={() => setSelected(null)} fullWidth maxWidth="xs">
      {selected && <><div className="dialog-art"><ListingArt find={selected} type={selected.type || illustrationType(selected.name)}/></div>
        <DialogTitle>{selected.name}</DialogTitle>
        <DialogContent><ListingDescription find={selected} full/><p className="detail-meta">{selected.source} · {selected.distance == null ? 'Local pickup' : selected.distance + ' mi'} · +{selected.points} XP</p>
          {!selected.url && <p className="sample-note">Sample find. Search the marketplace for similar real listings.</p>}
        </DialogContent>
        <DialogActions className="detail-actions">
          {randomMode && <Button onClick={pickRandomFind} disabled={visible.length < 2} startIcon={<Icon name="dice" size={17}/>}>Another find</Button>}
          <Button onClick={() => toggleSave(selected.id)}>{saved.includes(selected.id) ? 'Unsave' : 'Save'}</Button>
          <Button onClick={() => toggleClaim(selected.id)}>{claimed.includes(selected.id) ? 'Undo claim' : 'Claim find'}</Button>
          <Button variant="contained" component="a" href={selected.url || marketplaceUrl(selected.source, location, selected.name)} target="_blank" rel="noreferrer">{selected.url ? 'Open listing' : 'Search source'}</Button>
        </DialogActions>
      </>}
    </Dialog>
    <Snackbar open={!!notice} autoHideDuration={3500} onClose={() => setNotice('')} message={notice}/>
  </ThemeProvider>;
}

createRoot(document.getElementById('root')).render(<App/>);
