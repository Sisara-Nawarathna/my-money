/** @type {import('next').NextConfig} */
export default {
  poweredByHeader: false,
  async rewrites() {
    // the money app lives in public/app.html and is served at "/"
    return { beforeFiles: [{ source: "/", destination: "/app.html" }] };
  },
  async headers() {
    return [
      { source: "/fonts/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
      { source: "/app.html", headers: [{ key: "Cache-Control", value: "no-cache" }] },
    ];
  },
};
