import { epochMillisTransformer } from './epoch-millis.transformer';

describe('epochMillisTransformer', () => {
  it('parses MySQL string values to numbers on read', () => {
    expect(epochMillisTransformer.from!('1764460800000')).toBe(1764460800000);
    expect(epochMillisTransformer.from!(0)).toBe(0);
    expect(epochMillisTransformer.from!('0')).toBe(0);
  });

  it('returns null for empty database values', () => {
    expect(epochMillisTransformer.from!(null)).toBeNull();
    expect(epochMillisTransformer.from!(undefined)).toBeNull();
    expect(epochMillisTransformer.from!('')).toBeNull();
  });

  it('writes numbers unchanged', () => {
    expect(epochMillisTransformer.to!(Date.UTC(2026, 10, 30))).toBe(
      Date.UTC(2026, 10, 30),
    );
    expect(epochMillisTransformer.to!(null)).toBeNull();
  });
});