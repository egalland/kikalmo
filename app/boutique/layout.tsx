import type { Metadata } from 'next';
import { publicMetadata } from '../../lib/seo';
export const metadata: Metadata = publicMetadata('Boutique de cosmétiques — Kikalmo', 'Personnalisez votre personnage Kikalmo avec des coiffures, costumes et accessoires à débloquer avec les pièces gagnées en jouant.', '/boutique');
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
