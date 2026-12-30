export interface Localizacao {
  nome: string;
  endereco: string;
  detalhes: string;
  cep: string;
  iframeUrl: string;
  mapsUrl: string;
  descricao: string;
}

const DEFAULT_LOCATION: Localizacao = {
  nome: 'Distrito61 BJJ — Brazilian Jiu-Jitsu',
  endereco: 'SGAS II, Quadra 615, Bloco D, Lotes 108/109',
  detalhes: 'Paróquia Sagrado Coração de Jesus e Nossa Senhora das Mercês, Asa Sul, Brasília - DF',
  cep: '70200-750',
  iframeUrl: 'https://maps.google.com/maps?q=Par%C3%B3quia%20Sagrado%20Cora%C3%A7%C3%A3o%20de%20Jesus%20e%20Nossa%20Senhora%20das%20Merc%C3%AAs%2C%20SGAS%20II%2C%20Quadra%20615%2C%20Asa%20Sul%2C%20Bras%C3%ADlia%20-%20DF&t=&z=17&ie=UTF8&iwloc=&output=embed',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Par%C3%B3quia+Sagrado+Cora%C3%A7%C3%A3o+de+Jesus+e+Nossa+Senhora+das+Merc%C3%AAs+SGAS+II+Quadra+615+Asa+Sul+Bras%C3%ADlia+DF',
  descricao: 'Nosso tatame principal fica localizado na Paróquia Sagrado Coração de Jesus e Nossa Senhora das Mercês, na SGAS II, Quadra 615 (Asa Sul, Brasília - DF). Um local seguro, com excelente infraestrutura e estacionamento fácil.'
};

export const locationService = {
  getLocation(): Localizacao {
    try {
      const stored = localStorage.getItem('sfbjj_location');
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.error('Erro ao obter localização:', e);
    }
    return DEFAULT_LOCATION;
  },

  saveLocation(location: Localizacao): void {
    try {
      localStorage.setItem('sfbjj_location', JSON.stringify(location));
      // Dispara evento customizado para notificar outras partes do app que possam estar abertas
      window.dispatchEvent(new Event('sfbjj_location_changed'));
    } catch (e) {
      console.error('Erro ao salvar localização:', e);
    }
  }
};

export default locationService;
