export interface TarjetaPalabra {
  palabra: string;
  fonetica: string | null;
  audio: string | null;
  audioLicencia: { name: string; url: string } | null;
  significados: {
    categoria: string;
    definiciones: { definicion: string; ejemplo: string | null }[];
  }[];
  sinonimos: string[];
}
