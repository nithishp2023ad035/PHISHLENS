// API request logger
export const apiLogger = (req, res, next) => {
  const start = Date.now();
  const { method, originalUrl, ip, headers } = req;
  
  // Log request
  console.log(`[${new Date().toISOString()}] ${method} ${originalUrl} - IP: ${ip}`);

  // Store original res.json
  const originalJson = res.json.bind(res);
  
  // Override res.json to log response
  res.json = function(data) {
    const duration = Date.now() - start;
    const { statusCode } = res;
    
    console.log(
      `[${new Date().toISOString()}] ${method} ${originalUrl} - ` +
      `Status: ${statusCode} - Duration: ${duration}ms`
    );
    
    // Log errors
    if (statusCode >= 400) {
      console.error(`Error response:`, data);
    }
    
    return originalJson(data);
  };

  next();
};

// Error logging utility
export const logError = (error, context = {}) => {
  const timestamp = new Date().toISOString();
  console.error(`[${timestamp}] ERROR:`, {
    message: error.message,
    stack: error.stack,
    ...context,
  });
};
