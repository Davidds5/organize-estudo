import { redirect } from 'next/navigation';

export default function DiarioRedirectPage() {
  redirect('/?tab=historico');
}
