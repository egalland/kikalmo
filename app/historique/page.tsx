import { redirect } from 'next/navigation';

export default function HistoryRedirect() {
  redirect('/statistiques?vue=parties');
}
