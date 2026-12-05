import { Redirect } from 'expo-router';

import { authClient } from '@/lib/api';

export default function IndexScreen() {
  // The session is read from SecureStore first, so a signed-in person goes straight in, even offline.
  const { data, isPending } = authClient.useSession();
  if (isPending) return null;
  return <Redirect href={data ? '/home' : '/login'} />;
}
