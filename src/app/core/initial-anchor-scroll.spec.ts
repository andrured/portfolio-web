import { anchorId } from './initial-anchor-scroll';

describe('anchorId', () => {
  it('quita la almohadilla', () => {
    expect(anchorId('#certificaciones')).toBe('certificaciones');
  });
  it('devuelve vacío sin ancla', () => {
    expect(anchorId('')).toBe('');
    expect(anchorId('#')).toBe('');
  });
  it('decodifica y tolera secuencias inválidas', () => {
    expect(anchorId('#sobre%20mi')).toBe('sobre mi');
    expect(anchorId('#%E0%A4%A')).toBe('');
  });
});
