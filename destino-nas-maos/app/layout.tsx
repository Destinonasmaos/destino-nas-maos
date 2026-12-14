import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Destino nas Mãos | Uma leitura simbólica da sua palma',
  description: 'Uma experiência digital de quiromancia simbólica, com interpretações personalizadas das linhas da palma da mão.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
