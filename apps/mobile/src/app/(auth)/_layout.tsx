import { Slot, usePathname } from 'expo-router';

import { AuthScreen } from '@/components/auth-screen';

export default function AuthLayout() {
  const pathname = usePathname();
  const mode = pathname.endsWith('/register') ? 'register' : 'login';

  return (
    <>
      <AuthScreen mode={mode} />
      <Slot />
    </>
  );
}
