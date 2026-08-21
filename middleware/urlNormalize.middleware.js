/**
 * @file urlNormalize.middleware.js
 * @description Middleware to normalize URLs (lowercase path, handle trailing slashes, clean duplicate slashes, strip tracking params).
 */

'use strict';

const urlNormalize = (req, res, next) => {
  // 1. Skip API calls and static assets with file extensions
  if (req.path.startsWith('/api') || req.path.includes('.')) {
    return next();
  }

  const originalPath = req.path;
  let normalizedPath = originalPath;

  // 2. Convert to lowercase
  normalizedPath = normalizedPath.toLowerCase();

  // 3. Remove duplicate slashes (e.g., //path/to//item -> /path/to/item)
  normalizedPath = normalizedPath.replace(/\/+/g, '/');

  // 4. Handle trailing slash (except root '/')
  if (normalizedPath.length > 1 && normalizedPath.endsWith('/')) {
    normalizedPath = normalizedPath.slice(0, -1);
  }

  // If path normalization resulted in an empty string (highly unlikely but safe check), reset to root
  if (normalizedPath === '') {
    normalizedPath = '/';
  }

  // 5. Pretty URLs: Strip tracking query parameters & empty query parameters
  const query = { ...req.query };
  let queryChanged = false;
  const unwantedParams = ['utm_source', 'utm_medium', 'utm_campaign', 'gclid', 'fbclid', 'ref'];

  for (const key of Object.keys(query)) {
    if (unwantedParams.includes(key) || query[key] === '' || query[key] === undefined) {
      delete query[key];
      queryChanged = true;
    }
  }

  // Check if original query had empty parameters or tracking parameters
  // Note: req.query is pre-parsed by Express. Let's compare keys and values.
  const originalKeys = Object.keys(req.query);
  const newKeys = Object.keys(query);
  
  if (originalKeys.length !== newKeys.length || queryChanged) {
    queryChanged = true;
  }

  const needsRedirect = (originalPath !== normalizedPath) || queryChanged;

  if (needsRedirect) {
    let newUrl = normalizedPath;
    if (newKeys.length > 0) {
      const qs = new URLSearchParams(query).toString();
      newUrl += '?' + qs;
    }
    return res.redirect(301, newUrl);
  }

  next();
};

module.exports = urlNormalize;
