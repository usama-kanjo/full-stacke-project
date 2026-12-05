if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is not defined in environment variables");
}

const durationPattern = /^\d+[smhd]$/;

const accessExpires = process.env.JWT_EXPIRES_IN || "15m";
const refreshExpires = process.env.JWT_REFRESH_EXPIRES_IN || "30d";

if (!durationPattern.test(accessExpires)) {
  throw new Error(
    `Invalid JWT_EXPIRES_IN format: "${accessExpires}". Expected like "15m", "7d", "1h"`,
  );
}

if (!durationPattern.test(refreshExpires)) {
  throw new Error(
    `Invalid JWT_REFRESH_EXPIRES_IN format: "${refreshExpires}". Expected like "30d"`,
  );
}

const jwtConfig = {
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: accessExpires,
  JWT_REFRESH_EXPIRES_IN: refreshExpires,
  JWT_COOKIE_EXPIRES: Number(process.env.JWT_COOKIE_EXPIRES) || 30,
  ACCESS_COOKIE: "token",
  REFRESH_COOKIE: "refreshToken",
  REFRESH_COOKIE_PATH: "/api/v1/user",
};

export default jwtConfig;
