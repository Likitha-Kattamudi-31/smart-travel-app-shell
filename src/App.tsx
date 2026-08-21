import './index.css';

import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type {
  AttractionSelectedEventDetail,
  DestinationSelectedEventDetail,
  NavigationSelectedEventDetail,
  NavigationSection,
  WeatherUpdatedEventDetail,
} from '@smart-travel/shared-types';
import { destination$, setCurrentDestination, travelSessionService } from '@smart-travel/shared-state';

const DESTINATION_STORAGE_KEY = 'smart-travel-selected-destination';
const RECENT_DESTINATIONS_STORAGE_KEY = 'smart-travel-recent-destinations';
const SECTION_STORAGE_KEY = 'smart-travel-active-section';
const SELECTED_TRIP_STORAGE_KEY = 'smart-travel-selected-trip';

const navigationSections: NavigationSection[] = [
  'home',
  'destinations',
  'weather',
  'attractions',
  'itinerary',
  'profile',
  'trips',
];

interface Trip {
  id: string;
  destination: string;
  country: string;
  status: 'Upcoming' | 'Completed' | 'Planned';
  startDate: string;
  endDate: string;
  activities: number;
  travelers: number;
  budget: string;
  notes: string;
  itinerary: string[];
}

const trips: Trip[] = [
  { id: 'tokyo', destination: 'Tokyo', country: 'Japan', status: 'Upcoming', startDate: 'Sep 12', endDate: 'Sep 18', activities: 5, travelers: 2, budget: '$4,800', notes: 'A balance of city highlights, local food, and quiet temple time.', itinerary: ['09:00 Breakfast', '10:30 Tokyo Tower', '13:00 Lunch', '15:00 Shibuya Crossing', '19:00 Dinner'] },
  { id: 'paris', destination: 'Paris', country: 'France', status: 'Completed', startDate: 'May 02', endDate: 'May 07', activities: 8, travelers: 2, budget: '$3,900', notes: 'A cultural week through museums, neighborhoods, and cafés.', itinerary: ['09:00 Café breakfast', '10:30 Eiffel Tower', '13:00 Lunch', '15:00 Louvre Museum', '19:00 Dinner by the Seine'] },
  { id: 'dubai', destination: 'Dubai', country: 'UAE', status: 'Planned', startDate: 'Nov 10', endDate: 'Nov 15', activities: 6, travelers: 3, budget: '$5,200', notes: 'Modern architecture, waterfront evenings, and desert experiences.', itinerary: ['09:00 Breakfast', '10:30 Burj Khalifa', '13:00 Lunch', '15:00 Dubai Mall', '19:00 Dinner'] },
];

const Destination = lazy(
  () => import('destination_mfe/Destination')
);

const Weather = lazy(
  () => import('weather_mfe/Weather')
);

const Attractions = lazy(
  () => import('attractions_mfe/Attractions')
);

const Navigation = lazy(
  () => import('navigation_mfe/Navigation')
);

const Itinerary = lazy(
  () => import('itinerary_mfe/Itinerary')
);

const Profile = lazy(
  () => import('profile_mfe/Profile')
);

function App() {
  const [selectedDestination, setSelectedDestination] =
    useState<DestinationSelectedEventDetail | null>(null);
  const [recentDestinations, setRecentDestinations] =
    useState<DestinationSelectedEventDetail[]>(() => {
      try {
        const savedRecentDestinations = localStorage.getItem(RECENT_DESTINATIONS_STORAGE_KEY);
        if (!savedRecentDestinations) return [];

        const parsedDestinations = JSON.parse(savedRecentDestinations) as unknown;
        if (!Array.isArray(parsedDestinations)) return [];

        const restoredDestinations = parsedDestinations.filter(
          (destination): destination is DestinationSelectedEventDetail =>
            typeof destination === 'object' &&
            destination !== null &&
            typeof (destination as DestinationSelectedEventDetail).id === 'string' &&
            typeof (destination as DestinationSelectedEventDetail).name === 'string' &&
            typeof (destination as DestinationSelectedEventDetail).country === 'string'
        ).slice(0, 5);
        restoredDestinations.slice().reverse().forEach((destination) => {
          travelSessionService.addRecentDestination(destination);
        });
        return restoredDestinations;
      } catch {
        return [];
      }
    });
  const [activeSection, setActiveSection] = useState<NavigationSection>(() => {
    try {
      const savedSection = localStorage.getItem(SECTION_STORAGE_KEY);
      return savedSection && navigationSections.includes(savedSection as NavigationSection)
        ? (savedSection as NavigationSection)
        : 'home';
    } catch {
      return 'home';
    }
  });
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [isTripsOpen, setIsTripsOpen] = useState(false);
  const [openTrip, setOpenTrip] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SELECTED_TRIP_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [tripSearch, setTripSearch] = useState('');
  const [tripFilter, setTripFilter] = useState<'All' | Trip['status']>('All');
  const [latestWeather, setLatestWeather] = useState<WeatherUpdatedEventDetail | null>(null);
  const [latestAttraction, setLatestAttraction] = useState<AttractionSelectedEventDetail | null>(null);
  const [pendingDestinationName, setPendingDestinationName] = useState('');
  const accountRef = useRef<HTMLDivElement>(null);
  const destinationOptions: Record<string, DestinationSelectedEventDetail> = {
    Tokyo: { id: 'tokyo', name: 'Tokyo', country: 'Japan' },
    Paris: { id: 'paris', name: 'Paris', country: 'France' },
    'New York': { id: 'new-york', name: 'New York', country: 'USA' },
    Dubai: { id: 'dubai', name: 'Dubai', country: 'UAE' },
    Singapore: { id: 'singapore', name: 'Singapore', country: 'Singapore' },
  };

  const rememberDestination = (destination: DestinationSelectedEventDetail) => {
    setRecentDestinations((currentDestinations) => {
      const updatedDestinations = [
        destination,
        ...currentDestinations.filter((current) => current.id !== destination.id),
      ].slice(0, 5);

      try {
        localStorage.setItem(
          RECENT_DESTINATIONS_STORAGE_KEY,
          JSON.stringify(updatedDestinations)
        );
      } catch {
        // Recent destinations are optional persistence for this POC.
      }

      return updatedDestinations;
    });
  };

  useEffect(() => {
    try {
      const savedDestination = localStorage.getItem(DESTINATION_STORAGE_KEY);
      if (savedDestination) {
        const parsedDestination = JSON.parse(savedDestination) as DestinationSelectedEventDetail;
        if (parsedDestination.id && parsedDestination.name) {
          setSelectedDestination(parsedDestination);
          setPendingDestinationName(parsedDestination.name);
          setCurrentDestination(parsedDestination);
        }
      }
    } catch {
      localStorage.removeItem(DESTINATION_STORAGE_KEY);
    }

    const handleDestinationSelected = (event: Event) => {
      const customEvent = event as CustomEvent<DestinationSelectedEventDetail>;
      setSelectedDestination(customEvent.detail);
      setPendingDestinationName(customEvent.detail.name);
      setCurrentDestination(customEvent.detail);
      rememberDestination(customEvent.detail);
      travelSessionService.addRecentDestination(customEvent.detail);
      try {
        localStorage.setItem(DESTINATION_STORAGE_KEY, JSON.stringify(customEvent.detail));
      } catch {
        // Local storage is optional persistence for this POC.
      }
    };

    window.addEventListener('destination-selected', handleDestinationSelected);

    return () => {
      window.removeEventListener('destination-selected', handleDestinationSelected);
    };
  }, []);

  useEffect(() => {
    const handleWeatherUpdated = (event: Event) => {
      setLatestWeather((event as CustomEvent<WeatherUpdatedEventDetail>).detail);
    };
    const handleAttractionSelected = (event: Event) => {
      const detail = (event as CustomEvent<AttractionSelectedEventDetail>).detail;
      setLatestAttraction(detail);
    };
    window.addEventListener('weather-updated', handleWeatherUpdated);
    window.addEventListener('attraction-selected', handleAttractionSelected);
    return () => {
      window.removeEventListener('weather-updated', handleWeatherUpdated);
      window.removeEventListener('attraction-selected', handleAttractionSelected);
    };
  }, []);

  useEffect(() => {
    const subscription = destination$.subscribe((destination) => {
      if (!destination) return;
      setSelectedDestination(destination);
      setPendingDestinationName(destination.name);
      rememberDestination(destination);
      travelSessionService.addRecentDestination(destination);
      try {
        localStorage.setItem(DESTINATION_STORAGE_KEY, JSON.stringify(destination));
      } catch {
        // Current destination persistence is optional for this POC.
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const handleNavigationSelected = (event: Event) => {
      const customEvent = event as CustomEvent<NavigationSelectedEventDetail>;
      if (!navigationSections.includes(customEvent.detail.section)) return;
      setActiveSection(customEvent.detail.section);
    };

    window.addEventListener('navigation-selected', handleNavigationSelected);

    return () => {
      window.removeEventListener('navigation-selected', handleNavigationSelected);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SECTION_STORAGE_KEY, activeSection);
    } catch {
      // Local storage is optional persistence for this POC.
    }
  }, [activeSection]);

  useEffect(() => {
    if (!selectedDestination || activeSection === 'home' || activeSection === 'destinations') return;
    const replayTimer = window.setTimeout(() => {
      window.dispatchEvent(
        new CustomEvent<DestinationSelectedEventDetail>('destination-selected', {
          detail: selectedDestination,
        })
      );
      if (activeSection === 'attractions' && latestWeather) {
        window.dispatchEvent(new CustomEvent<WeatherUpdatedEventDetail>('weather-updated', { detail: latestWeather }));
      }
      if (activeSection === 'itinerary' && latestAttraction?.destinationId === selectedDestination.id) {
        window.dispatchEvent(new CustomEvent<AttractionSelectedEventDetail>('attraction-selected', { detail: latestAttraction }));
      }
    }, 0);
    return () => window.clearTimeout(replayTimer);
  }, [activeSection, latestAttraction, latestWeather, selectedDestination]);

  useEffect(() => {
    const handleOutsideAccountClick = (event: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setIsAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideAccountClick);
    return () => document.removeEventListener('mousedown', handleOutsideAccountClick);
  }, []);

  const navigateTo = (section: NavigationSection) => {
    window.dispatchEvent(
      new CustomEvent<NavigationSelectedEventDetail>('navigation-selected', {
        detail: { section },
      })
    );
    setIsAccountMenuOpen(false);
    setIsTripsOpen(section === 'trips');
  };

  const viewRecentDestination = (destination: DestinationSelectedEventDetail) => {
    setSelectedDestination(destination);
    rememberDestination(destination);
    travelSessionService.addRecentDestination(destination);
    try {
      localStorage.setItem(DESTINATION_STORAGE_KEY, JSON.stringify(destination));
    } catch {
      // Current destination persistence is optional for this POC.
    }
    window.dispatchEvent(
      new CustomEvent<DestinationSelectedEventDetail>('destination-selected', {
        detail: destination,
      })
    );
    navigateTo('destinations');
  };

  const changeCurrentDestination = () => {
    const destination = destinationOptions[pendingDestinationName];
    if (!destination) return;
    setCurrentDestination(destination);
    window.dispatchEvent(new CustomEvent<DestinationSelectedEventDetail>('destination-selected', { detail: destination }));
  };

  const signOut = () => {
    localStorage.removeItem(DESTINATION_STORAGE_KEY);
    localStorage.removeItem(SECTION_STORAGE_KEY);
    localStorage.removeItem('smart-travel-preferences');
    setSelectedDestination(null);
    navigateTo('home');
  };

  const renderActiveSection = () => {
    if (activeSection === 'home') {
      return (
        <section className="shell__home">
          <div className="shell__home-heading">
            <div>
              <p className="shell__eyebrow">OVERVIEW</p>
              <h2>Welcome back, Likitha</h2>
              <p>Here is your travel workspace at a glance.</p>
            </div>
            <div className="shell__home-destination">
              <span>Current destination</span>
              <strong>{selectedDestination?.name ?? 'No destination selected'}</strong>
              <small>{selectedDestination?.country ?? 'Choose a destination to get started'}</small>
            </div>
          </div>
          <div className="shell__summary-grid">
            {[
              ['Weather', 'View current conditions', 'weather', '☼'],
              ['Attractions', 'Explore recommended places', 'attractions', '✦'],
              ['Itinerary', 'Review your trip schedule', 'itinerary', '☷'],
              ['Trips', `${trips.length} planned journeys`, 'trips', '↗'],
            ].map(([title, detail, section, icon]) => (
              <button className="shell__summary-card" type="button" key={title} onClick={() => navigateTo(section as NavigationSection)}>
                <span className="shell__summary-icon">{icon}</span>
                <strong>{title}</strong>
                <small>{detail}</small>
                <span className="shell__summary-arrow">→</span>
              </button>
            ))}
          </div>
          <div className="shell__continue">
            <div><span className="shell__continue-mark">✈</span><div><strong>Continue planning your trip</strong><p>Select a destination to unlock live weather, attractions, and an itinerary.</p></div></div>
            <button type="button" onClick={() => navigateTo('destinations')}>Explore destinations <span>→</span></button>
          </div>
          <section className="shell__recent" aria-labelledby="recent-destinations-title">
            <div className="shell__recent-heading">
              <div>
                <p className="shell__eyebrow">YOUR HISTORY</p>
                <h3 id="recent-destinations-title">Recently Viewed Destinations</h3>
              </div>
              {recentDestinations.length > 0 && <span>{recentDestinations.length} of 5</span>}
            </div>
            {recentDestinations.length === 0 ? (
              <p className="shell__recent-empty">Your recently viewed destinations will appear here.</p>
            ) : (
              <div className="shell__recent-list">
                {recentDestinations.map((destination) => (
                  <article className="shell__recent-card" key={destination.id}>
                    <div className="shell__recent-icon">{destination.name.slice(0, 2).toUpperCase()}</div>
                    <div><strong>{destination.name}</strong><small>{destination.country}</small></div>
                    <button type="button" onClick={() => viewRecentDestination(destination)}>View</button>
                  </article>
                ))}
              </div>
            )}
          </section>
        </section>
      );
    }

    if (isTripsOpen || activeSection === 'trips') {
      const visibleTrips = trips.filter((trip) => {
        const matchesFilter = tripFilter === 'All' || trip.status === tripFilter;
        const query = tripSearch.toLowerCase();
        return matchesFilter && `${trip.destination} ${trip.country} ${trip.status}`.toLowerCase().includes(query);
      });
      return <section className="shell__trips"><div className="shell__trips-heading"><p className="shell__eyebrow">TRAVEL COLLECTION</p><h2>My Trips</h2><p>{trips.length} saved journeys across your travel collection.</p></div><div className="shell__trip-controls"><input value={tripSearch} onChange={(event) => setTripSearch(event.target.value)} placeholder="Search trips..." aria-label="Search trips" /><div>{(['All', 'Upcoming', 'Completed', 'Planned'] as const).map((filter) => <button type="button" className={tripFilter === filter ? 'shell__filter shell__filter--active' : 'shell__filter'} key={filter} onClick={() => setTripFilter(filter)}>{filter}</button>)}</div></div><div className="shell__trip-list">{visibleTrips.map((trip) => <article className="shell__trip-card" key={trip.id}><div><span className="shell__trip-status">{trip.status}</span><h3>{trip.destination}</h3><p>{trip.country} · {trip.startDate} - {trip.endDate} · {trip.activities} activities · {trip.travelers} travelers</p></div><div className="shell__trip-actions"><button type="button" onClick={() => { setOpenTrip(openTrip === trip.id ? null : trip.id); localStorage.setItem(SELECTED_TRIP_STORAGE_KEY, trip.id); travelSessionService.setSelectedTrip({ id: trip.id, destination: trip.destination, country: trip.country }); }}>{openTrip === trip.id ? 'Hide Trip' : 'View Trip'}</button><button type="button" onClick={() => { const destination = { id: trip.id, name: trip.destination, country: trip.country }; travelSessionService.setSelectedTrip({ id: trip.id, destination: trip.destination, country: trip.country }); setSelectedDestination(destination); localStorage.setItem(DESTINATION_STORAGE_KEY, JSON.stringify(destination)); window.dispatchEvent(new CustomEvent<DestinationSelectedEventDetail>('destination-selected', { detail: destination })); navigateTo('destinations'); }}>Continue Planning</button></div>{openTrip === trip.id && <div className="shell__trip-details"><strong>{trip.destination} trip details</strong><span>Budget: {trip.budget} · {trip.notes}</span>{trip.itinerary.map((item) => <span key={item}>{item}</span>)}<button type="button" onClick={() => setOpenTrip(null)}>Close</button></div>}</article>)}</div>{visibleTrips.length === 0 && <p className="shell__loading">No trips match your search.</p>}</section>;
    }

    const remoteBySection = {
      destinations: [Destination, 'Loading Destination MFE...'],
      weather: [Weather, 'Loading Weather MFE...'],
      attractions: [Attractions, 'Loading Attractions MFE...'],
      itinerary: [Itinerary, 'Loading Itinerary MFE...'],
      profile: [Profile, 'Loading Profile MFE...'],
    } as const;
    const remote = remoteBySection[activeSection as Exclude<NavigationSection, 'home' | 'trips'>];
    const Remote = remote[0];
    return <section className="shell__remote-card shell__remote-card--active"><Suspense fallback={<p className="shell__loading">{remote[1]}</p>}><Remote /></Suspense></section>;
  };

  return (
    <div className="shell">
      <header className="shell__header">
        <div className="shell__brand">
          <span className="shell__brand-mark">ST</span>
          <div>
            <strong>Smart Travel Planner</strong>
            <span>Travel operations workspace</span>
          </div>
        </div>
        <div className="shell__account-wrap" ref={accountRef}>
          <button className="shell__user" type="button" onClick={() => setIsAccountMenuOpen((open) => !open)} aria-expanded={isAccountMenuOpen}>
          <span className="shell__avatar">LK</span>
          <span>Likitha K.</span>
          <span className="shell__status">Online</span>
          <span className="shell__chevron">⌄</span>
          </button>
          {isAccountMenuOpen && <div className="shell__account-menu"><button type="button" onClick={() => navigateTo('profile')}>Profile</button><button type="button" onClick={() => navigateTo('trips')}>My Trips</button><button type="button" onClick={() => { localStorage.setItem('smart-travel-open-preferences', 'true'); navigateTo('profile'); window.setTimeout(() => window.dispatchEvent(new CustomEvent('profile-preferences-requested')), 0); }}>Preferences</button><button type="button" onClick={signOut}>Sign out</button></div>}
        </div>
      </header>

      <div className="shell__body">
        <aside className="shell__sidebar">
          <div className="shell__sidebar-label">Workspace</div>
          <Suspense fallback={<p className="shell__loading">Loading navigation...</p>}>
            <Navigation />
          </Suspense>
        </aside>

        <main className="shell__main">
          <div className="shell__breadcrumb">Workspace / {activeSection}</div>
          <section className="shell__hero">
            <div>
              <p className="shell__eyebrow">TRIP COMMAND CENTER</p>
              <h1>Plan with confidence.</h1>
              <p>Coordinate destinations, live conditions, and trip details from one connected workspace.</p>
            </div>
            <div className="shell__destination-badge">
              <span>Current destination</span>
              <select value={pendingDestinationName || selectedDestination?.name || ''} onChange={(event) => setPendingDestinationName(event.target.value)} aria-label="Change current destination">
                <option value="" disabled>Choose a destination</option>
                {Object.keys(destinationOptions).map((destination) => <option key={destination}>{destination}</option>)}
              </select>
              <button type="button" className="shell__destination-set" onClick={changeCurrentDestination}>Set Current</button>
              <small>{selectedDestination?.country ?? 'Choose a destination'}</small>
            </div>
          </section>

          {renderActiveSection()}
        </main>
      </div>
    </div>
  );
}

export default App;