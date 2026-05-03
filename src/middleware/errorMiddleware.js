
const errorHandler = (err, req, res, next) => {
  console.error(`[Error] ${err.message}`);

 
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: "Validation failed", details: messages });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(409).json({ error: `'${field}' already exists` });
  }

  if (err.message?.startsWith("CORS:")) {
    return res.status(403).json({ error: err.message });
  }

  const status = err.status || 500;
  res.status(status).json({
    error: err.message || "Internal server error",
  });
};

export default errorHandler;
