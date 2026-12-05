import { AuthRouteTransition } from "@/components/auth/auth-route-transition"

export default function AuthLayout() {
  // Read on the server: the Google button only shows when its OAuth client is configured.
  const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
  return <AuthRouteTransition googleEnabled={googleEnabled} />
}
