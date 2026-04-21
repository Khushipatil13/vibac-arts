/**
 * Styles: root layout also links `/tailwind.app.css` (built by `npm run tailwind:emit`
 * before dev/build) so Tailwind still loads if `/_next/static/css/*` 404s.
 *
 * If anything still looks unstyled: stop all Node servers, run `npm run dev:clean`,
 * hard-refresh. Match NEXTAUTH_URL to the port you use (e.g. :3001).
 */
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true
};

export default nextConfig;
