const jwt = require("jsonwebtoken");

exports.signToken = (payload, expiresIn = "7d") => {
    if (!process.env.JWT_SECRET) throw new Error("Falta JWT_SECRET en variables de entorno");
    const options ={};
    if (expiresIn) options.expiresIn = expiresIn;
    return jwt.sign(payload, process.env.JWT_SECRET, options);
};

exports.verifyToken = (token) => {
  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET no está definido");
    throw new Error("Falta JWT_SECRET en variables de entorno");
  }
  return jwt.verify(token, process.env.JWT_SECRET);
};
