const { validationResult, formatValidationErrors } = require('../utils/validators');
const ApiResponse = require('../utils/response.util');

/**
 * Validation Middleware
 * Checks for validation errors and returns formatted response
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const formattedErrors = formatValidationErrors(errors);
    return ApiResponse.validationError(res, formattedErrors);
  }
  
  next();
};

module.exports = validate;