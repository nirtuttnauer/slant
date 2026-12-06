// Where the Slant docs live, apart from the docs list itself
// (shared/slant-docs.mjs, which re-exports these), so the site's entry
// chunk can link to the docs without carrying every page's description.

export const slantPackage = '@tutn/slant';
export const slantRepo = 'https://github.com/nirtuttnauer/slant/tree/main/react';
export const labSlug = 'lab';
export const docsSlug = 'lab/slant/docs';
export const docPath = slug => `${docsSlug}/${slug}`;
