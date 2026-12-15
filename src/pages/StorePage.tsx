import { useMemo, useState } from 'react';
import {
  ArrowRightIcon,
  Disc3Icon,
  HeadphonesIcon,
  LayersIcon,
  LockKeyholeIcon,
  SearchIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  XIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { BeatStore } from '../components/BeatStore';
import { CheckoutButton } from '../components/CheckoutButton';
import { DesignServices } from '../components/DesignServices';
import { DocumentTitle } from '../components/DocumentTitle';
import { Footer } from '../components/Footer';
import { PageHero } from '../components/PageHero';
import { StudioBooking } from '../components/StudioBooking';
import { filterStoreProducts, STORE_PRODUCTS, type StoreProduct } from '../utils/platformData';

type StoreFilter = 'all' | StoreProduct['divisionCategory'];

const STORE_CATEGORIES: Array<{ id: StoreFilter; label: string }> = [
  { id: 'all', label: 'All store items' },
  { id: 'beats', label: 'Beats & Music' },
  { id: 'vst', label: 'VST Plugins & Software' },
  { id: 'digital', label: 'Digital Packs & Tools' },
  { id: 'services', label: 'Production & Services' },
];

export function StorePage() {
  const [category, setCategory] = useState<StoreFilter>('all');
  const [query, setQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<StoreProduct | null>(null);

  const filteredProducts = useMemo(
    () => filterStoreProducts(STORE_PRODUCTS, category, query),
    [category, query],
  );

  return (
    <>
      <DocumentTitle
        title="Lukulu Store"
        description="Shop beats, licensing options, VST plugin listings, digital sample packs, studio booking deposits and release design services."
      />
      <PageHero
        compact
        eyebrow="Lukulu Recordings · Division 03"
        title="Lukulu Store"
        description="Beats, licensing tiers, VST production tools, sample packs, studio bookings and release artwork in one trusted marketplace backed by server-verified pricing."
        aside={
          <div className="page-hero__route-note">
            <ShieldCheckIcon aria-hidden="true" />
            <p className="console-label">TRUSTED CHECKOUT</p>
            <strong>Server-controlled catalogue &amp; entitlements</strong>
            <span>
              Prices come strictly from configured server records. Pending plugin activations and
              audio previews are clearly marked—never simulated.
            </span>
          </div>
        }
      />

      <section className="signal-section section-pad section-paper" aria-labelledby="store-catalogue-heading">
        <div className="page-shell">
          <div className="academy-panel__head">
            <div>
              <p className="console-label">01 · STORE CATALOGUE &amp; SEARCH</p>
              <h2 id="store-catalogue-heading">Browse products &amp; services</h2>
              <p>
                Filter across beats, VST software listings, production packs, and creative services.
                Inspect any item before checkout or consultation enquiry.
              </p>
            </div>
            <Link to="/account" className="button button-quiet">
              <LockKeyholeIcon aria-hidden="true" />
              <span>My Account &amp; Orders</span>
            </Link>
          </div>

          <div className="course-library__tools mt-6">
            <div className="course-filter" role="group" aria-label="Filter store categories">
              {STORE_CATEGORIES.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={category === tab.id ? 'is-active' : ''}
                  aria-pressed={category === tab.id}
                  onClick={() => setCategory(tab.id)}
                >
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>
            <label className="course-search">
              <span>Search Lukulu Store</span>
              <div>
                <SearchIcon aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Try “Amapiano”, “VST”, “mixing” or “Indlela”"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear store search"
                  >
                    <XIcon aria-hidden="true" />
                  </button>
                )}
              </div>
            </label>
          </div>

          <div className="course-library__status" role="status" aria-live="polite">
            <strong className="tabular-nums">{filteredProducts.length}</strong>{' '}
            {filteredProducts.length === 1 ? 'listing' : 'listings'} matched
          </div>

          {filteredProducts.length === 0 ? (
            <div className="course-empty">
              <SearchIcon aria-hidden="true" />
              <h3>No matching store items</h3>
              <p>Try another keyword or switch back to all store categories.</p>
              <button
                type="button"
                className="button button-quiet"
                onClick={() => {
                  setQuery('');
                  setCategory('all');
                }}
              >
                Reset store filters
              </button>
            </div>
          ) : (
            <div className="store-catalog-grid">
              {filteredProducts.map((product) => (
                <article key={product.id} className="division-card store-product-card">
                  <div className="division-card__meta">
                    <span>{product.genreOrType}</span>
                    {product.bpm && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{product.bpm} BPM</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{product.statusBadge}</span>
                  </div>
                  <h3>{product.title}</h3>
                  <p>{product.description}</p>
                  <p className="store-product-card__price tabular-nums">{product.priceLabel}</p>
                  <ul className="store-feature-list">
                    {product.features.map((feat) => (
                      <li key={feat}>{feat}</li>
                    ))}
                  </ul>
                  <div className="division-card__actions">
                    <button
                      type="button"
                      className="button button-quiet"
                      onClick={() => setSelectedProduct(product)}
                    >
                      <span>View details</span>
                      <ArrowRightIcon aria-hidden="true" />
                    </button>
                    {product.enquiryPath && (
                      <Link to={product.enquiryPath} className="button button-quiet">
                        <span>Enquire</span>
                      </Link>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}

          {selectedProduct && (
            <aside
              className="store-detail-drawer"
              aria-label={`Product details for ${selectedProduct.title}`}
            >
              <div className="store-detail-drawer__head">
                <div>
                  <p className="console-label">
                    PRODUCT SHEET · {selectedProduct.genreOrType.toUpperCase()}
                  </p>
                  <h3>{selectedProduct.title}</h3>
                </div>
                <button
                  type="button"
                  className="button button-quiet"
                  onClick={() => setSelectedProduct(null)}
                >
                  <XIcon aria-hidden="true" />
                  <span>Close</span>
                </button>
              </div>
              <div className="store-detail-drawer__body">
                <dl className="academy-summary-facts">
                  <div>
                    <dt>Type</dt>
                    <dd>{selectedProduct.genreOrType}</dd>
                  </div>
                  {selectedProduct.bpm && (
                    <div>
                      <dt>Tempo</dt>
                      <dd className="tabular-nums">{selectedProduct.bpm} BPM</dd>
                    </div>
                  )}
                  <div>
                    <dt>Price / Terms</dt>
                    <dd className="tabular-nums">{selectedProduct.priceLabel}</dd>
                  </div>
                  <div>
                    <dt>Audio Preview</dt>
                    <dd>
                      {selectedProduct.audioPreviewStatus === 'pending_upload'
                        ? 'Preview audio upload pending (not fabricated)'
                        : 'Not applicable'}
                    </dd>
                  </div>
                  <div>
                    <dt>Fulfilment Status</dt>
                    <dd>{selectedProduct.statusBadge}</dd>
                  </div>
                </dl>
                <div>
                  <p className="text-sm text-text-muted">{selectedProduct.description}</p>
                  <div className="division-card__actions mt-4">
                    {selectedProduct.checkoutMode === 'stripe_catalogue' &&
                    selectedProduct.checkoutItemId ? (
                      <CheckoutButton
                        itemId={selectedProduct.checkoutItemId}
                        context={{ service: selectedProduct.title }}
                        className="button button-primary"
                      >
                        Proceed to Stripe checkout
                      </CheckoutButton>
                    ) : (
                      <Link
                        to={selectedProduct.enquiryPath || '/enquire'}
                        className="button button-primary"
                      >
                        Request availability / consultation
                      </Link>
                    )}
                    {selectedProduct.divisionCategory === 'beats' && selectedProduct.slug && (
                      <CheckoutButton
                        itemId={`beat_${selectedProduct.slug}_premium`}
                        context={{ beat: selectedProduct.title, licence: 'premium' }}
                        className="button button-quiet"
                      >
                        Buy Premium WAV + Stems (R800)
                      </CheckoutButton>
                    )}
                  </div>
                </div>
              </div>
            </aside>
          )}
        </div>
      </section>

      <section className="signal-section section-pad" aria-label="Store technical notice">
        <div className="page-shell">
          <div className="store-trust-strip">
            <div>
              <HeadphonesIcon aria-hidden="true" />
              <strong>Beats &amp; Licences</strong>
              <p>Non-exclusive licences checkout through server-mapped Stripe Prices; exclusives verify availability first.</p>
            </div>
            <div>
              <SlidersHorizontalIcon aria-hidden="true" />
              <strong>VST Software Status</strong>
              <p>Listed transparently as specification/pending until serial-key activation &amp; licensing server are live.</p>
            </div>
            <div>
              <LayersIcon aria-hidden="true" />
              <strong>Digital Entitlements</strong>
              <p>Paid downloads require verified webhook entitlement inside My Account—no open public file URLs.</p>
            </div>
            <div>
              <Disc3Icon aria-hidden="true" />
              <strong>Creative Consultations</strong>
              <p>Mixing, mastering, beat customisation and design work start cleanly via deposits or enquiries.</p>
            </div>
          </div>
        </div>
      </section>

      <BeatStore />
      <StudioBooking />
      <DesignServices />
      <Footer />
    </>
  );
}
