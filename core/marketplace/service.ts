import type { MarketplaceItem } from '../../shared/types.js';

// These are real upstream repositories, not fabricated individual packages.
const SOURCE_ITEMS: MarketplaceItem[] = [
  { id: 'spicetify-themes', name: 'Spicetify Community Themes', description: 'Upstream community theme repository. Browse the actual source tree and its current theme packages.', category: 'source', repository: 'spicetify/spicetify-themes', url: 'https://github.com/spicetify/spicetify-themes', source: 'spicetify-official' },
  { id: 'spicetify-marketplace', name: 'Spicetify Marketplace', description: 'Official Marketplace project. It supports browsing themes, extensions and CSS snippets; custom apps currently require manual installation upstream.', category: 'source', repository: 'spicetify/marketplace', url: 'https://github.com/spicetify/marketplace', source: 'spicetify-official' },
  { id: 'spicetify-cli', name: 'Spicetify CLI & API', description: 'The upstream CLI source, documentation and API implementation used as a compatibility research reference.', category: 'source', repository: 'spicetify/cli', url: 'https://github.com/spicetify/cli', source: 'spicetify-official' },
];

export async function getMarketplaceSources(): Promise<MarketplaceItem[]> {
  // The first checkpoint links to verified upstream catalogs. Individual package
  // ingestion is intentionally deferred until their live manifest formats are mapped.
  return SOURCE_ITEMS;
}
