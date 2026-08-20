/**
 * @file pagination.js
 * @description Reusable pagination helper for Mongoose queries.
 * Extracts query params, builds skip/limit, and returns meta.
 */

/**
 * Parse and validate pagination parameters from query string.
 * @param {object} query - Express request.query object.
 * @returns {{ page: number, limit: number, skip: number }}
 */
const parsePagination = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

/**
 * Parse sort parameters from query string.
 * @param {object} query - Express request.query object.
 * @param {string} [defaultSort='-createdAt'] - Default sort field.
 * @returns {object} Mongoose sort object.
 */
const parseSort = (query, defaultSort = '-createdAt') => {
  const sortStr = query.sort || defaultSort;
  const sortObj = {};
  sortStr.split(',').forEach((field) => {
    if (field.startsWith('-')) {
      sortObj[field.slice(1)] = -1;
    } else {
      sortObj[field] = 1;
    }
  });
  return sortObj;
};

/**
 * Parse search/filter fields from query string.
 * @param {object} query - Express request.query.
 * @param {string[]} allowedFields - Fields allowed for filtering.
 * @returns {object} Mongoose filter object.
 */
const parseFilters = (query, allowedFields = []) => {
  const filters = {};
  allowedFields.forEach((field) => {
    if (query[field] !== undefined && query[field] !== '') {
      filters[field] = query[field];
    }
  });
  return filters;
};

/**
 * Execute a paginated Mongoose query.
 * @param {import('mongoose').Model} Model - Mongoose model.
 * @param {object} filter - MongoDB filter object.
 * @param {object} options - Query options.
 * @param {number} options.page - Page number.
 * @param {number} options.limit - Items per page.
 * @param {number} options.skip - Documents to skip.
 * @param {object} [options.sort] - Sort object.
 * @param {string} [options.populate] - Fields to populate.
 * @param {string} [options.select] - Fields to select/exclude.
 * @returns {Promise<{ data: Array, total: number, page: number, limit: number, pages: number }>}
 */
const paginateQuery = async (Model, filter, { page, limit, skip, sort = { createdAt: -1 }, populate = '', select = '' }) => {
  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const computedSkip = skip !== undefined ? skip : (parsedPage - 1) * parsedLimit;

  let query = Model.find(filter).skip(computedSkip).limit(parsedLimit).sort(sort);

  if (select) query = query.select(select);
  if (populate) {
    if (typeof populate === 'string') {
      const populateFields = populate.split(',').map((f) => f.trim());
      populateFields.forEach((field) => {
        query = query.populate(field);
      });
    } else if (Array.isArray(populate)) {
      populate.forEach((field) => {
        query = query.populate(field);
      });
    } else {
      query = query.populate(populate);
    }
  }

  const [data, total] = await Promise.all([
    query.lean(),
    Model.countDocuments(filter),
  ]);

  return {
    data,
    total,
    page: parsedPage,
    limit: parsedLimit,
    pages: Math.ceil(total / parsedLimit),
    hasNext: parsedPage * parsedLimit < total,
    hasPrev: parsedPage > 1,
  };
};

module.exports = { parsePagination, parseSort, parseFilters, paginateQuery, paginate: paginateQuery };
